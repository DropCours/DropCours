CREATE DATABASE IF NOT EXISTS dropcours CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dropcours;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  mot_de_passe VARCHAR(255) NOT NULL,
  role ENUM('super_admin','admin','teacher','student') NOT NULL DEFAULT 'student',
  actif TINYINT(1) NOT NULL DEFAULT 1,
  cree_par INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cree_par) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titre VARCHAR(200) NOT NULL,
  description TEXT,
  niveau ENUM('debutant','intermediaire','avance') NOT NULL DEFAULT 'debutant',
  categorie_id INT NULL,
  professeur_id INT NOT NULL,
  statut ENUM('brouillon','en_attente','publie','refuse') NOT NULL DEFAULT 'brouillon',
  motif_refus TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (categorie_id) REFERENCES categories(id) ON DELETE SET NULL,
  FOREIGN KEY (professeur_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lessons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cours_id INT NOT NULL,
  titre VARCHAR(200) NOT NULL,
  contenu LONGTEXT,
  video_url VARCHAR(255) NULL,
  position INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cours_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS enrollments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  etudiant_id INT NOT NULL,
  cours_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_inscription (etudiant_id, cours_id),
  FOREIGN KEY (etudiant_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (cours_id) REFERENCES courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS progress (
  id INT AUTO_INCREMENT PRIMARY KEY,
  etudiant_id INT NOT NULL,
  lecon_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_progression (etudiant_id, lecon_id),
  FOREIGN KEY (etudiant_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (lecon_id) REFERENCES lessons(id) ON DELETE CASCADE
);
