// Senaryo ürünlerinin ortak HTML kabuğu. `duzgun` false ise dil ve mobil etiketleri bilerek eksik bırakılır.
export const iskelet = ({ duzgun, lang = duzgun, viewport = duzgun, baslik, bas = '', css, govde, js = '' }) => `<!doctype html>
<html${lang ? ' lang="tr"' : ''}>
<head>
<meta charset="utf-8">
${viewport ? '<meta name="viewport" content="width=device-width, initial-scale=1">\n' : ''}<title>${baslik}</title>
${bas ? `${bas}\n` : ''}<style>
*{box-sizing:border-box;margin:0}
body{font-family:"Segoe UI",system-ui,sans-serif;line-height:1.5}
button{font:inherit;cursor:pointer}
button:focus-visible{outline:3px solid #111;outline-offset:2px}
${css}
</style>
</head>
<body>
${govde}
${js ? `<script>\n${js}\n</script>` : ''}
</body>
</html>`;
