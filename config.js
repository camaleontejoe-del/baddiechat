// Configurazione di BaddieChat (versione web). Sono gli stessi valori dell'app Android.
// Nota: la chiave "publishable" di Supabase è pubblica per progettazione (sta anche dentro l'APK).
window.BADDIE_CONFIG = {
  supabaseUrl: "https://fazphoygmuwevqkxvkxg.supabase.co",
  supabaseAnonKey: "sb_publishable_Z6qgwl6uHEb4CVq2ZI9V0A_ccMdnaN0",
  retentionDays: 7,

  // Notifiche push (facoltative). Servono i dati di una "app Web" registrata in Firebase
  // (vedi la guida GUIDA_WEB.md). Finché appId e vapidKey sono vuoti,
  // l'app funziona lo stesso ma avvisa solo quando è aperta.
  firebase: {
    apiKey: "AIzaSyDUQFNoqfE699m-xi1I87BowKUphzxrmnI",            // dalla console Firebase: app Web -> firebaseConfig -> apiKey
    projectId: "baddiechat-9c8f0",
    messagingSenderId: "136033986175",
    appId: "1:136033986175:web:31dbee2ab5e076a597814a",             // dalla console Firebase: app Web -> firebaseConfig -> appId (inizia con 1:136033986175:web:)
    vapidKey: "BA0A7YdStK0wM9cv3522eN3i1nQ0zVbs3LB9lMNRP0fcGy80TBYgia2YYZT5RbzpHkAzbnElOpOli6qIMl6eiK8"           // Impostazioni progetto -> Cloud Messaging -> Certificati push web -> chiave pubblica
  }
};
