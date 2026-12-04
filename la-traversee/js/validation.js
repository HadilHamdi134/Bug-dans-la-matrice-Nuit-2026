/* La Traversée — règles de validation des formulaires (fonctions pures : renvoient un message d'erreur, ou "" si la valeur est valide). */
export const valider = {
  nom(texte) {
    const t = texte.trim();
    if (!t) return "Renseignez ce champ.";
    if (!/^[\p{L}][\p{L}' -]{1,59}$/u.test(t)) return "Utilisez uniquement des lettres, espaces, apostrophes ou tirets (2 caractères minimum).";
    return "";
  },
  email(texte) {
    const t = texte.trim();
    if (!t) return "Renseignez votre adresse e-mail.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return "Saisissez une adresse e-mail valide, par exemple prenom@exemple.fr.";
    return "";
  },
  telephone(texte) {
    const t = texte.trim();
    if (!t) return "";                                            // facultatif
    const chiffres = t.replace(/\D/g, "");
    if (!/^\+?[0-9 ().-]+$/.test(t) || chiffres.length < 8 || chiffres.length > 15) return "Saisissez un numéro valide (8 à 15 chiffres).";
    return "";
  },
};
