/* Datos de conexión con tu proyecto de Firebase.
   No son un secreto: identifican el proyecto y van a la vista en cualquier web que use Firebase.
   Lo que protege los datos es el inicio de sesión y las reglas de Firestore (firestore.rules).
   Se copian de: consola de Firebase → Configuración del proyecto → Tus aplicaciones → app web. */
(function () {
  var MR = window.MR = window.MR || {};
  MR.FIREBASE = null;
})();
