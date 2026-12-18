const emailValide = (email) => typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const idValide = (valeur) => Number.isInteger(Number(valeur)) && Number(valeur) > 0;
const texteValide = (valeur, min = 1, max = 255) => typeof valeur === 'string' && valeur.trim().length >= min && valeur.trim().length <= max;
const motDePasseValide = (valeur) => typeof valeur === 'string' && valeur.length >= 8;

module.exports = { emailValide, idValide, texteValide, motDePasseValide };
