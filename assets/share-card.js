(function () {
  'use strict';
  const dataNode = document.getElementById('share-poem-data');
  const dialog = document.getElementById('share-poem-dialog');
  const trigger = document.getElementById('share-poem-open');
  if (!dataNode || !dialog || !trigger || typeof dialog.showModal !== 'function') return;
  const data = JSON.parse(dataNode.textContent);
  const preview = document.getElementById('share-poem-preview');
  const status = document.getElementById('share-poem-status');
  const download = document.getElementById('share-poem-download');
  const share = document.getElementById('share-poem-send');
  const link = document.getElementById('share-poem-url');
  const copy = document.getElementById('share-poem-copy');
  const close = document.getElementById('share-poem-close');
  const styles = getComputedStyle(document.body);
  const color = name => styles.getPropertyValue(name).trim();
  const serif = '"Karuta Serif SC", "Songti SC", "Noto Serif CJK SC", serif';
  const japanese = color('--ja-serif').replace(/,\s*serif\s*$/, '') + ', "Karuta Serif SC", serif';
  const sans = color('--sans');
  let imageUrl, imageFile, generation;
  link.value = data.url;
  trigger.parentElement.hidden = false;

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Image could not be loaded'));
      image.src = src;
    });
  }

  // Keep the upper and lower verses separate, with room above each for ruby.
  function drawVerse(ctx, phrases, y) {
    let baseSize = 54;
    const gap = 3, phraseGap = 34;
    function measure() {
      const readingSize = Math.round(baseSize * .44);
      const widths = phrases.map(tokens => tokens.map(token => {
        ctx.font = `400 ${baseSize}px ${japanese}`;
        const base = ctx.measureText(token[0]).width;
        ctx.font = `400 ${readingSize}px ${japanese}`;
        return Math.max(base, token[1] ? ctx.measureText(token[1]).width + 10 : 0);
      }));
      const width = widths.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0) + gap * (row.length - 1), 0) + phraseGap * (phrases.length - 1);
      return { widths, width, readingSize };
    }
    let layout = measure();
    while (layout.width > 880 && baseSize > 44) { baseSize -= 1; layout = measure(); }
    if (layout.width > 880) throw new Error('Verse exceeds the card layout');
    let x = (1080 - layout.width) / 2;
    ctx.textAlign = 'center';
    phrases.forEach((tokens, phraseIndex) => {
      tokens.forEach((token, index) => {
        const width = layout.widths[phraseIndex][index];
        const center = x + width / 2;
        ctx.fillStyle = color('--ink');
        ctx.font = `400 ${baseSize}px ${japanese}`;
        ctx.fillText(token[0], center, y);
        if (token[1]) {
          ctx.fillStyle = color('--ruby');
          ctx.font = `400 ${layout.readingSize}px ${japanese}`;
          ctx.fillText(token[1], center, y - baseSize - 20);
        }
        x += width + (index + 1 < tokens.length ? gap : 0);
      });
      x += phraseGap;
    });
  }

  function wrapText(ctx, text, maxWidth) {
    const rows = [];
    let line = '';
    for (const char of Array.from(text)) {
      if (ctx.measureText(line + char).width > maxWidth && line &&
          !'，。！？：；、）》」』】…'.includes(char)) {
        rows.push(line); line = char;
      } else line += char;
    }
    if (line) rows.push(line);
    return rows;
  }

  async function generate() {
    const chineseText = '小倉百人一首第首含义诗译选自扫码阅读完整解读读和歌，记歌牌' + data.translation + data.poetic.translator + data.poetic.book_title + data.poetic.lines.join('');
    const japaneseText = data.author + data.annotated.flatMap(line => line.flat()).join('');
    await Promise.all([
      document.fonts.load(`400 38px "Karuta Serif SC"`, chineseText),
      document.fonts.load(`400 62px ${japanese}`, japaneseText)
    ]);
    await document.fonts.ready;
    const [qr, motif] = await Promise.all([
      loadImage(data.qr), data.motif ? loadImage(data.motif) : Promise.resolve(null)
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1440;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable');
    ctx.fillStyle = color('--paper'); ctx.fillRect(0, 0, 1080, 1440);
    ctx.fillStyle = color('--wash'); ctx.fillRect(48, 185, 984, 455);
    ctx.strokeStyle = color('--line'); ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 984, 1344);
    if (motif) {
      ctx.save(); ctx.beginPath(); ctx.rect(48, 185, 984, 455); ctx.clip();
      ctx.globalAlpha = .24; ctx.drawImage(motif, 650, 170, 400, 400); ctx.restore();
    }
    ctx.fillStyle = color('--accent'); ctx.textAlign = 'left';
    ctx.font = `400 29px ${serif}`; ctx.fillText('小倉百人一首', 100, 126);
    ctx.textAlign = 'right'; ctx.font = `400 25px ${sans}`;
    ctx.fillText('第' + data.number + '首', 980, 126);
    drawVerse(ctx, data.annotated.slice(0, 3), 335);
    drawVerse(ctx, data.annotated.slice(3), 493);
    ctx.textAlign = 'right'; ctx.fillStyle = color('--muted');
    ctx.font = `400 31px ${japanese}`; ctx.fillText(data.author, 950, 594);
    ctx.textAlign = 'left'; ctx.fillStyle = color('--accent');
    ctx.font = `400 25px ${sans}`; ctx.fillText('含义', 100, 704);
    ctx.fillStyle = color('--ink');
    let fontSize = 36, lines;
    do {
      ctx.font = `400 ${fontSize}px ${serif}`;
      lines = wrapText(ctx, data.translation, 880);
      if (lines.length <= 3) break;
      fontSize -= 2;
    } while (fontSize >= 28);
    if (lines.length > 3) throw new Error('Translation exceeds the card layout');
    lines.forEach((line, index) => ctx.fillText(line, 100, 765 + index * 58));
    ctx.fillStyle = color('--accent'); ctx.font = `400 25px ${sans}`;
    ctx.fillText('诗译 · ' + data.poetic.translator + ' 译', 100, 938);
    ctx.fillStyle = color('--ink'); ctx.font = `400 40px ${serif}`;
    data.poetic.lines.forEach((line, index) => ctx.fillText(line, 100, 1001 + index * 65));
    ctx.fillStyle = color('--muted'); ctx.font = `400 23px ${serif}`;
    ctx.fillText('选自《' + data.poetic.book_title + '》', 100, 1123);
    ctx.strokeStyle = color('--line'); ctx.beginPath(); ctx.moveTo(100, 1170); ctx.lineTo(980, 1170); ctx.stroke();
    ctx.fillStyle = color('--ink'); ctx.font = `400 29px ${serif}`;
    ctx.fillText('读和歌，记歌牌', 100, 1250);
    ctx.fillStyle = color('--muted'); ctx.font = `400 23px ${sans}`;
    ctx.fillText('扫码阅读完整解读', 100, 1302);
    ctx.font = `400 21px ${sans}`; ctx.fillText('ranliupenn.github.io/karuta', 100, 1343);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(qr, 780, 1190, 200, 200);
    const blob = await new Promise((resolve, reject) => canvas.toBlob(
      result => result ? resolve(result) : reject(new Error('PNG export failed')), 'image/png'));
    imageUrl = URL.createObjectURL(blob);
    imageFile = new File([blob], '百人一首-' + String(data.number).padStart(3, '0') + '.png', { type: 'image/png' });
    preview.src = imageUrl; preview.hidden = false;
    download.href = imageUrl; download.download = imageFile.name; download.hidden = false;
    share.hidden = !(navigator.canShare && navigator.canShare({ files: [imageFile] }));
    status.textContent = '图片可长按保存，也可使用下方按钮。';
    preview.parentElement.setAttribute('aria-busy', 'false');
  }

  trigger.addEventListener('click', () => {
    dialog.showModal();
    copy.textContent = '复制链接';
    if (imageFile) status.textContent = '图片可长按保存，也可使用下方按钮。';
    if (!generation) {
      status.textContent = '正在生成分享图片…';
      preview.parentElement.setAttribute('aria-busy', 'true');
      generation = generate().catch(() => {
        generation = null;
        preview.parentElement.setAttribute('aria-busy', 'false');
        status.textContent = '图片生成遇到问题，请关闭后重试。也可以复制网页链接。';
      });
    }
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => trigger.focus());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  share.addEventListener('click', async () => {
    if (!imageFile) return;
    share.disabled = true;
    try {
      await navigator.share({ files: [imageFile], title: '小倉百人一首 · 第' + data.number + '首', text: data.url });
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = '暂时无法直接分享，可保存图片或复制链接。';
    } finally { share.disabled = false; }
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(data.url); copy.textContent = '已复制链接';
    } catch (_) {
      link.focus(); link.select(); status.textContent = '请复制已选中的网页链接。';
    }
  });
  window.addEventListener('pagehide', event => {
    if (!event.persisted && imageUrl) URL.revokeObjectURL(imageUrl);
  });
}());
