const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const db = require('../src/config/db');
const User = require('../src/models/User');
const { emailValide, texteValide, motDePasseValide } = require('../src/utils/validation');

const creerSuperAdmin = async () => {
  const [nom, prenom, email, mot_de_passe] = process.argv.slice(2);
  if (!texteValide(nom, 2, 100) || !texteValide(prenom, 2, 100) || !emailValide(email) || !motDePasseValide(mot_de_passe)) {
    console.log('Usage : node creer_super_admin/super_admin.js <nom> <prenom> <email> <mot_de_passe>');
    process.exit(1);
  }
  try {
    if (await User.findByEmail(email)) {
      console.log('Cet email est déjà utilisé');
      process.exit(1);
    }
    const hash = await bcrypt.hash(mot_de_passe, 10);
    const id = await User.create({ nom, prenom, email, mot_de_passe: hash, role: 'super_admin' });
    console.log(`Super-admin créé avec l'id ${id}`);
  } catch (error) {
    console.error(error);
    process.exit(1);
  } finally {
    await db.end();
  }
};

creerSuperAdmin();
