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
    apiKey: "",            // dalla console Firebase: app Web -> firebaseConfig -> apiKey
    projectId: "baddiechat-9c8f0",
    messagingSenderId: "136033986175",
    appId: "",             // dalla console Firebase: app Web -> firebaseConfig -> appId (inizia con 1:136033986175:web:)
    vapidKey: ""           // Impostazioni progetto -> Cloud Messaging -> Certificati push web -> chiave pubblica
  }
};
