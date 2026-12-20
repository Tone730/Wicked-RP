'use strict';
// Round 9: i18n starter + accessibility settings.
const STRINGS={en:{connect:'Connect',switchAccount:'Switch account',updatePresence:'Update Presence',clear:'Clear'},
 es:{connect:'Conectar',switchAccount:'Cambiar cuenta',updatePresence:'Actualizar presencia',clear:'Borrar'},
 pt:{connect:'Conectar',switchAccount:'Trocar conta',updatePresence:'Atualizar presença',clear:'Limpar'}};
function t(lang,key){return (STRINGS[lang]&&STRINGS[lang][key])||STRINGS.en[key]||key;}
function accessibilitySettings(opts={}){return{reduceMotion:!!opts.reduceMotion,
 highContrast:!!opts.highContrast,largeText:!!opts.largeText,
 fontScale:opts.largeText?1.25:1};}
module.exports={STRINGS,t,accessibilitySettings};
