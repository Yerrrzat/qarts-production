// Графика клуба: герой, карта мира, артефакты. Всё — SVG в коде, без тяжёлых картинок.
window.CLUB_ART = (() => {
  const SKIN = ['#F6D3B3', '#E8B58E', '#C98E62', '#9C6644', '#6F4A33'];
  const HAIRC = ['#2B1D14', '#5A3A22', '#A0612B', '#D9B25F', '#C4472F', '#6B5FA8'];
  const OUTFIT = ['#2E7D6B', '#E58A3A', '#6E7FD1', '#C2557A', '#3FA7A0', '#D9A21B', '#17324D'];
  const BG = ['#E7F4F2', '#FFF1DC', '#ECEBFA', '#FBE7EE', '#EAF5DD', '#E9EEF3'];
  const HAIR = [
    c => `<path d="M30 46c0-18 12-27 30-27s30 9 30 27c-6-8-16-12-30-12s-24 4-30 12z" fill="${c}"/>`,
    c => `<path d="M28 52c-2-22 12-34 32-34s34 12 32 34c-3-10-8-15-14-17-6 6-26 8-36 2-6 3-11 8-14 15z" fill="${c}"/>`,
    c => `<path d="M28 50c0-20 13-31 32-31s32 11 32 31v28c-4 0-6-4-6-10V46c-8-6-18-8-26-8s-18 2-26 8v22c0 6-2 10-6 10z" fill="${c}"/>`,
    c => `<g fill="${c}"><circle cx="38" cy="30" r="10"/><circle cx="52" cy="22" r="11"/><circle cx="68" cy="22" r="11"/><circle cx="82" cy="30" r="10"/><circle cx="31" cy="42" r="8"/><circle cx="89" cy="42" r="8"/></g>`,
    c => `<path d="M30 48c0-19 12-29 30-29s30 10 30 29c-10-4-14-10-16-16-8 8-30 12-44 16z" fill="${c}"/><circle cx="60" cy="16" r="9" fill="${c}"/>`,
    () => ''];
  const ACC = [
    () => '',
    () => `<g fill="none" stroke="#17324D" stroke-width="3"><circle cx="49" cy="60" r="8"/><circle cx="71" cy="60" r="8"/><path d="M57 60h6"/></g>`,
    c => `<path d="M30 40c2-14 14-22 30-22s28 8 30 22z" fill="${c}"/><path d="M58 40h40c0 5-4 7-10 7H58z" fill="${c}" opacity=".85"/>`,
    () => `<g fill="#17324D"><path d="M28 56a32 32 0 0 1 64 0" fill="none" stroke="#17324D" stroke-width="4"/><rect x="22" y="52" width="11" height="18" rx="5"/><rect x="87" y="52" width="11" height="18" rx="5"/></g>`,
    () => `<path d="M84 30l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#F2B33D"/>`,
    () => `<g><circle cx="38" cy="34" r="6" fill="#F28CA8"/><circle cx="32" cy="38" r="5" fill="#F7B3C4"/><circle cx="36" cy="40" r="3" fill="#F2B33D"/></g>`];
  const avatar = (hero = {}, size = 96) => {
    const sk = SKIN[hero.skin % SKIN.length || 0], hc = HAIRC[hero.hairColor % HAIRC.length || 0], oc = OUTFIT[hero.color % OUTFIT.length || 0];
    const bg = BG[hero.bg % BG.length || 0], outfit = hero.outfit % 3 || 0;
    const body = [
      `<path d="M22 120c2-22 18-34 38-34s36 12 38 34z" fill="${oc}"/>`,
      `<path d="M22 120c2-22 18-34 38-34s36 12 38 34z" fill="${oc}"/><path d="M48 88l12 14 12-14" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`,
      `<path d="M22 120c2-22 18-34 38-34s36 12 38 34z" fill="${oc}"/><path d="M40 92c6 10 34 10 40 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><circle cx="60" cy="108" r="5" fill="#fff" opacity=".8"/>`][outfit];
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Герой ${(hero.nick || '').replace(/[<&"]/g, '')}"><circle cx="60" cy="60" r="60" fill="${bg}"/>${body}<rect x="52" y="74" width="16" height="16" rx="6" fill="${sk}"/><ellipse cx="60" cy="56" rx="27" ry="29" fill="${sk}"/>${HAIR[hero.hair % HAIR.length || 0](hc)}<circle cx="50" cy="60" r="3.4" fill="#17324D"/><circle cx="70" cy="60" r="3.4" fill="#17324D"/><path d="M52 71c5 5 11 5 16 0" fill="none" stroke="#17324D" stroke-width="3" stroke-linecap="round"/><circle cx="44" cy="68" r="4" fill="#F28C8C" opacity=".35"/><circle cx="76" cy="68" r="4" fill="#F28C8C" opacity=".35"/>${ACC[hero.acc % ACC.length || 0](oc)}</svg>`;
  };

  // ---------- артефакты ----------
  const ARTIFACT = {
    compass: c => `<circle cx="50" cy="50" r="40" fill="#fff" stroke="${c}" stroke-width="7"/><circle cx="50" cy="50" r="30" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="2 6"/><path d="M50 18l9 32-9 32-9-32z" fill="${c}"/><path d="M50 18l9 32H41z" fill="#B5475B"/><circle cx="50" cy="50" r="5" fill="#17324D"/>`,
    seed: c => `<ellipse cx="50" cy="80" rx="30" ry="9" fill="#C69A6B"/><path d="M50 80V44" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M50 56c-4-16-20-22-32-18 2 14 18 22 32 18z" fill="${c}"/><path d="M50 48c4-18 22-24 34-18-2 16-20 24-34 18z" fill="#9CCF5E"/><circle cx="50" cy="82" r="8" fill="#8A5A2B"/>`,
    crystal: c => `<path d="M50 10l26 26-26 56-26-56z" fill="${c}"/><path d="M50 10l26 26H24z" fill="#F7C08A"/><path d="M50 36v56M24 36l26 56M76 36L50 92" stroke="#fff" stroke-width="2" opacity=".6" fill="none"/><circle cx="34" cy="26" r="3" fill="#fff"/>`,
    tree: c => `<rect x="44" y="58" width="12" height="30" rx="4" fill="#8A5A2B"/><path d="M50 88c-8 0-14 4-18 8M50 88c8 0 14 4 18 8" stroke="#8A5A2B" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="50" cy="38" r="24" fill="${c}"/><circle cx="30" cy="50" r="15" fill="#E7B83A"/><circle cx="70" cy="50" r="15" fill="#E7B83A"/><circle cx="42" cy="30" r="4" fill="#B5475B"/><circle cx="60" cy="42" r="4" fill="#B5475B"/><circle cx="34" cy="52" r="4" fill="#B5475B"/>`,
  };
  const artifact = (id, color, size = 72, locked) => `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${locked ? `<circle cx="50" cy="50" r="40" fill="#E3E8EC"/><path d="M38 48v-8a12 12 0 0 1 24 0v8" fill="none" stroke="#9AA9B6" stroke-width="6"/><rect x="32" y="48" width="36" height="28" rx="6" fill="#9AA9B6"/>` : ARTIFACT[id](color)}</svg>`;

  // ---------- карта мира ----------
  const ICON = {
    island: c => `<ellipse cx="0" cy="14" rx="34" ry="12" fill="#F3DFAE"/><path d="M-2 12c0-14 2-26 6-34" stroke="#8A5A2B" stroke-width="4" fill="none"/><path d="M4-22c-10-8-22-6-28 2 10-2 18 0 28-2zM4-22c8-10 20-10 26-2-10-2-18 0-26 2zM4-22c2-12-4-20-12-22 4 8 6 14 12 22z" fill="${c}"/>`,
    garden: c => `<ellipse cx="0" cy="14" rx="34" ry="12" fill="#CFE6B3"/>${[-18, 0, 18].map((x, i) => `<path d="M${x} 12v-16" stroke="#4F8A2E" stroke-width="3"/><circle cx="${x}" cy="-8" r="7" fill="${['#F28CA8', '#F2B33D', '#E58A3A'][i]}"/><circle cx="${x}" cy="-8" r="2.5" fill="#fff"/>`).join('')}`,
    forest: c => `<ellipse cx="0" cy="14" rx="34" ry="12" fill="#BFD8C4"/>${[-16, 2, 18].map((x, i) => `<path d="M${x} ${-20 - i * 4}l12 ${30 + i * 4}h-24z" fill="${i === 1 ? c : '#3E9470'}"/>`).join('')}`,
    city: c => `<ellipse cx="0" cy="14" rx="34" ry="12" fill="#F6D8B8"/><rect x="-26" y="-12" width="14" height="26" fill="${c}"/><rect x="-10" y="-24" width="16" height="38" fill="#F2B33D"/><rect x="8" y="-6" width="16" height="20" fill="#C2557A"/>${[-22, -6, 12].map(x => `<rect x="${x}" y="0" width="4" height="4" fill="#fff"/>`).join('')}`,
    mountains: c => `<ellipse cx="0" cy="14" rx="34" ry="12" fill="#D9DDF3"/><path d="M-30 14l18-34 16 34z" fill="${c}"/><path d="M-6 14L14-30l20 44z" fill="#8F9CE0"/><path d="M14-30l6 12-6-3-6 3z" fill="#fff"/>`,
    metropolis: c => `<ellipse cx="0" cy="14" rx="34" ry="12" fill="#F1D3DE"/><rect x="-24" y="-20" width="12" height="34" fill="${c}"/><rect x="-8" y="-34" width="14" height="48" fill="#17324D"/><rect x="10" y="-26" width="12" height="40" fill="#E58A3A"/><path d="M-1-34v-8" stroke="#17324D" stroke-width="2"/>`,
    lab: c => `<ellipse cx="0" cy="14" rx="34" ry="12" fill="#E4D8F3"/><path d="M-8-26h16M-5-26v14l-14 22c-2 4 0 6 4 6h30c4 0 6-2 4-6L5-12v-14" fill="#fff" stroke="${c}" stroke-width="3"/><path d="M-14 6h28l4 4c0 2-2 2-4 2h-28c-2 0-4 0-4-2z" fill="${c}"/><circle cx="2" cy="-2" r="3" fill="${c}"/>`,
    land: c => `<ellipse cx="0" cy="14" rx="34" ry="12" fill="#F3E3B0"/><path d="M-4 12v-40" stroke="#17324D" stroke-width="3"/><path d="M-4-28l26 7-26 7z" fill="${c}"/><circle cx="-20" cy="6" r="5" fill="#E58A3A"/><circle cx="16" cy="8" r="4" fill="#6E7FD1"/>`,
    familylab: c => `<ellipse cx="0" cy="14" rx="30" ry="10" fill="#F7E7C6"/><path d="M-20 12V-6l20-16 20 16v18z" fill="#fff" stroke="${c}" stroke-width="3"/><rect x="-6" y="0" width="12" height="12" fill="${c}"/><path d="M-20-6L0-22 20-6" fill="none" stroke="#B5475B" stroke-width="5" stroke-linejoin="round"/>`,
  };
  const POS = { island: [90, 470], garden: [250, 420], forest: [110, 345], city: [260, 290], mountains: [90, 215], metropolis: [255, 150], lab: [95, 80], land: [250, 30], familylab: [180, 380] };
  // territories: [{id, name, color, state:'open'|'locked'|'soon', current}]
  const map = (territories, onPick) => {
    const order = ['island', 'garden', 'forest', 'city', 'mountains', 'metropolis', 'lab', 'land'];
    const pts = order.map(id => POS[id]);
    let road = `M${pts[0][0]} ${pts[0][1] + 10}`; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; road += ` C${a[0]} ${(a[1] + b[1]) / 2 + 10}, ${b[0]} ${(a[1] + b[1]) / 2 + 10}, ${b[0]} ${b[1] + 10}`; }
    const nodes = territories.map(t => {
      const [x, y] = POS[t.id], lk = t.state !== 'open';
      return `<g class="terr ${t.state}${t.current ? ' current' : ''}" data-id="${t.id}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${t.name}${lk ? ' — закрыто' : ''}">
        ${t.current ? `<circle r="44" cy="2" fill="${t.color}" opacity=".18" class="pulse"/>` : ''}
        <g ${lk ? 'filter="url(#gray)" opacity=".55"' : ''}>${ICON[t.id](t.color)}</g>
        ${lk ? `<g transform="translate(22 -22)"><circle r="11" fill="#fff" stroke="#9AA9B6" stroke-width="2"/><path d="M-4-1v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#6A7B89" stroke-width="2"/><rect x="-6" y="-1" width="12" height="9" rx="2" fill="#6A7B89"/></g>` : ''}
        <text y="40" text-anchor="middle" class="tlabel">${t.short || t.name}</text></g>`;
    }).join('');
    const svg = `<svg viewBox="0 0 340 530" class="worldmap" role="group" aria-label="Карта мира созидателей">
      <defs><filter id="gray"><feColorMatrix type="saturate" values="0"/></filter>
      <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDEFF5"/><stop offset="1" stop-color="#BFE1EA"/></linearGradient></defs>
      <rect width="340" height="530" rx="26" fill="url(#sea)"/>
      ${[[40, 130], [300, 90], [30, 290], [310, 360], [160, 500], [190, 230]].map(([x, y]) => `<path d="M${x} ${y}q6-4 12 0t12 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`).join('')}
      <path d="${road}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".9"/>
      <path d="${road}" fill="none" stroke="#F2B33D" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
      ${nodes}</svg>`;
    const wrap = document.createElement('div'); wrap.className = 'mapwrap'; wrap.innerHTML = svg;
    wrap.querySelectorAll('.terr').forEach(g => { const go = () => onPick && onPick(g.dataset.id); g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
    return wrap;
  };
  const terrIcon = (id, color, size = 64) => `<svg viewBox="-40 -45 80 70" width="${size}" height="${size * 70 / 80}" aria-hidden="true">${ICON[id](color)}</svg>`;
  return { avatar, artifact, map, terrIcon, OPTIONS: { skin: SKIN.length, hair: HAIR.length, hairColor: HAIRC.length, outfit: 3, color: OUTFIT.length, acc: ACC.length, bg: BG.length }, SKIN, HAIRC, OUTFIT, BG };
})();
