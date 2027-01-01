/**
 * Wicked RP — renderer process (Production v2.2)
 * Full UI logic with in-app guidance, validation, activity types, and expanded features.
 */

const DEFAULT_APP_ID = '1573677093601017927';
const APP_VERSION = '2.3.0';

// ---------------------------------------------------------------- activity types
// type codes match Discord's ActivityType: 0=Playing, 1=Streaming, 2=Listening, 3=Watching, 4=Custom, 5=Competing
const ACTIVITY_TYPES = [
  { id: 'playing', type: 0, name: 'Playing', icon: '🎮', details: 'Gaming', state: 'Playing an epic game' },
  { id: 'streaming', type: 1, name: 'Streaming', icon: '🔴', details: 'Streaming', state: 'Live on Twitch', url: 'https://twitch.tv/' },
  { id: 'listening', type: 2, name: 'Listening to Music', icon: '🎵', details: 'Listening to Music', state: 'Favorite playlist' },
  { id: 'watching', type: 3, name: 'Watching', icon: '📺', details: 'Watching', state: 'Great movie' },
  { id: 'custom', type: 4, name: 'Custom Status', icon: '💬', details: '', state: 'My custom status' },
  { id: 'competing', type: 5, name: 'Competing', icon: '🏆', details: 'Competing', state: 'Ranked match' },
];

// ---------------------------------------------------------------- translations (i18n)
const TRANSLATIONS = {
  en: {
    appName: 'Wicked RP',
    appTag: 'Discord Rich Presence',
    presence: 'Presence',
    media: 'Media Manager',
    profiles: 'Profiles',
    settings: 'Settings',
    connected: 'Connected to Discord',
    disconnected: 'Disconnected',
    connect: 'Connect',
    disconnect: 'Disconnect',
    appIdLabel: 'Application ID',
    appIdPlaceholder: 'e.g. 1573677093601017927',
    appIdCopyHint: 'Copy to clipboard',
    devPortalBtn: 'Dev Portal',
    devPortalTitle: 'Open Discord Developer Portal',
    devPortalDesc: 'Create your Discord application and upload custom images here.',
    activityType: 'Activity Type',
    activityName: 'Activity Name',
    activityNameReq: '*',
    details: 'Details',
    detailsPlaceholder: 'What are you doing?',
    overrideAppId: 'Override App ID',
    startTime: 'Start Time (Unix seconds)',
    startTimeHint: 'Leave blank to start now',
    endTime: 'End Time (Unix seconds)',
    endTimeHint: 'Shows a countdown when set',
    largeImageKey: 'Large Image Key',
    largeImageHint: 'Select from Media Manager or enter Discord asset key',
    largeImageText: 'Large Image Hover Text',
    smallImageKey: 'Small Image Key',
    smallImageHint: 'Small badge on the corner',
    smallImageText: 'Small Image Hover Text',
    button1Label: 'Button 1 Label',
    button1Url: 'Button 1 URL',
    button2Label: 'Button 2 Label',
    button2Url: 'Button 2 URL',
    partySize: 'Party Size',
    partyMax: 'Party Max',
    matchSecret: 'Match Secret',
    joinSecret: 'Join Secret',
    spectateSecret: 'Spectate Secret',
    applyPresence: 'Apply Presence',
    clearPresence: 'Clear Presence',
    clearAll: 'Clear All Fields',
    quickPresets: 'Quick Presets',
    applyPreset: 'Apply Preset',
    livePreview: 'Live Preview',
    online: '● Online',
    offline: '● Offline',
    saveProfile: 'Save Profile',
    newProfile: 'New Profile',
    profileNamePlaceholder: 'Enter profile name...',
    load: 'Load',
    delete: 'Delete',
    deleteConfirm: 'Delete this profile?',
    profileSaved: 'Profile saved.',
    profileLoaded: 'Profile loaded.',
    startOnBoot: 'Start on Windows Login',
    startOnBootDesc: 'Launch Wicked RP automatically when you log into Windows.',
    minimizeToTray: 'Minimize to Tray',
    minimizeToTrayDesc: 'Keep Wicked RP running in the system tray when you close the window.',
    autoApply: 'Auto-apply on Startup',
    autoApplyDesc: 'Restore your last presence when Wicked RP starts.',
    defaultAppId: 'Default Application ID',
    defaultAppIdDesc: 'Create one at the Discord Developer Portal. Custom images require a verified app.',
    language: 'Language',
    appearance: 'Appearance',
    comingSoon: 'Coming Soon',
    comingSoonDesc: 'Music bot status, server events, preset scheduler, cloud sync, and game auto-detection planned for v2.3.',
    uploadMedia: 'Upload Image/Video',
    uploadHint: 'JPG, PNG, GIF, WebP, MP4, WebM — max 25MB each',
    allMedia: 'All Media',
    imagesOnly: 'Images Only',
    videosOnly: 'Videos Only',
    useSelectedImage: 'Use Selected Image',
    noMedia: 'No media yet',
    noMediaDesc: 'Upload images or videos to use in your presence.',
    about: 'About Wicked RP',
    help: 'Help & Manual',
    discordServer: 'Discord Server',
    github: 'GitHub',
    version: 'v2.6.0',
    settingsSaved: 'Settings saved.',
    presenceApplied: 'Presence applied to Discord.',
    presenceCleared: 'Presence cleared.',
    presenceRestored: 'Last presence restored.',
    presenceUpdated: 'Presence updated.',
    pleaseEnterActivity: 'Please enter an activity name.',
    pleaseConfigureActivity: 'Please configure an activity first.',
    enterProfileName: 'Please enter a profile name.',
    failedToConnect: 'Failed to connect:',
    failedToDisconnect: 'Failed to disconnect:',
    failedToInitialize: 'Failed to initialize:',
    mediaDeleted: 'Media deleted.',
    mediaUploaded: 'Media uploaded successfully.',
    aboutTitle: 'About Wicked RP',
    aboutDesc: 'A modern, customizable Discord Rich Presence manager. Rebranded remake of Custom RP.',
    aboutVersion: 'Version 2.6.0',
    aboutAuthor: 'Wicked Development',
    aboutLicense: 'MIT License',
    aboutDiscord: 'Built with Electron and discord-rpc',
    helpTitle: 'Help & Manual',
    helpShortcuts: 'Keyboard Shortcuts',
    shortcutApply: 'Ctrl + Enter — Apply Presence',
    shortcutClear: 'Esc — Clear Presence',
    shortcutHelp: 'F1 — Open Help',
    shortcutMedia: 'Ctrl + O — Open Media Manager',
    shortcutSave: 'Ctrl + S — Save Profile',
    helpSetup: 'Setup Guide',
    helpSetup1: '1. Create a Discord Application at https://discord.com/developers/applications',
    helpSetup2: '2. Copy the Application ID and paste it into Wicked RP',
    helpSetup3: '3. Click Connect (make sure Discord desktop is running)',
    helpSetup4: '4. Configure your presence and click Apply Presence',
    helpImages: 'Custom Images',
    helpImages1: 'Images require uploading to Discord Developer Portal → Rich Presence → Art Assets',
    helpImages2: 'Copy the asset Name into the Image Key field in Wicked RP',
    exportProfiles: 'Export Profiles',
    importProfiles: 'Import Profiles',
    exportSuccess: 'Profiles exported successfully.',
    importSuccess: 'Profiles imported successfully.',
    importInvalid: 'Invalid import file.',
    skip: 'Skip',
    next: 'Next',
    finish: 'Finish',
    general: 'General',
    discord: 'Discord',
    playing: 'Playing',
    somethingAwesome: 'Something awesome',
    welcomeTitle: 'Welcome to Wicked RP',
    welcomeDesc: 'Let\'s set up your Discord Rich Presence in just a few steps.',
    step1Title: 'Connect to Discord',
    step1Desc: 'Enter your Discord Application ID to connect.',
    step1Hint: 'Get your Application ID at the Discord Developer Portal.',
    step2Title: 'Choose Your Activity',
    step2Desc: 'Pick what you\'re doing and customize how it appears on Discord.',
    step3Title: 'You\'re Ready!',
    step3Desc: 'Wicked RP is configured. Your presence will auto-restore on startup.',
    gettingStarted: 'Getting Started',
    gettingStartedDesc: 'New to Wicked RP? Follow the steps below to set up your first presence.',
    step: 'Step',
    of: 'of',
    invalidAppId: 'Please enter a valid Application ID (18-19 digits).',
    invalidStartTime: 'Please enter a valid start time (Unix seconds).',
    invalidEndTime: 'Please enter a valid end time (Unix seconds).',
    endBeforeStart: 'End time must be after start time.',
    copySuccess: 'Copied to clipboard!',
    discordNotRunning: 'Discord desktop is not running. Please start Discord first.',
    testConnection: 'Test Connection',
    testing: 'Testing...',
    connectionTested: 'Connection successful!',
    activityTypes: {
      playing: 'Playing',
      streaming: 'Streaming',
      listening: 'Listening to Music',
      watching: 'Watching',
      competing: 'Competing',
    },
  },
  es: {
    appName: 'Wicked RP',
    appTag: 'Presencia de Discord',
    presence: 'Presencia',
    media: 'Gestor de Medios',
    profiles: 'Perfiles',
    settings: 'Configuración',
    connected: 'Conectado a Discord',
    disconnected: 'Desconectado',
    connect: 'Conectar',
    disconnect: 'Desconectar',
    appIdLabel: 'ID de Aplicación',
    appIdPlaceholder: 'ej. 1573677093601017927',
    appIdCopyHint: 'Copiar al portapapeles',
    devPortalBtn: 'Portal Dev',
    devPortalTitle: 'Abrir Portal para Desarrolladores de Discord',
    devPortalDesc: 'Crea tu aplicación de Discord y sube imágenes personalizadas aquí.',
    activityType: 'Tipo de Actividad',
    activityName: 'Nombre de Actividad',
    activityNameReq: '*',
    details: 'Detalles',
    detailsPlaceholder: '¿Qué estás haciendo?',
    overrideAppId: 'Anular ID de App',
    startTime: 'Hora de Inicio (segundos Unix)',
    startTimeHint: 'Deja en blanco para comenzar ahora',
    endTime: 'Hora de Fin (segundos Unix)',
    endTimeHint: 'Muestra una cuenta regresiva cuando se configura',
    largeImageKey: 'Clave de Imagen Grande',
    largeImageHint: 'Selecciona del Gestor de Medios o ingresa una clave de activo de Discord.',
    largeImageText: 'Texto de Imagen Grande (al pasar el mouse)',
    smallImageKey: 'Clave de Imagen Pequeña',
    smallImageHint: 'Insignia pequeña en la esquina',
    smallImageText: 'Texto de Imagen Pequeña',
    button1Label: 'Etiqueta de Botón 1',
    button1Url: 'URL de Botón 1',
    button2Label: 'Etiqueta de Botón 2',
    button2Url: 'URL de Botón 2',
    partySize: 'Tamaño del Grupo',
    partyMax: 'Máximo del Grupo',
    matchSecret: 'Clave de Partido',
    joinSecret: 'Clave de Unión',
    spectateSecret: 'Clave de Espectador',
    applyPresence: 'Aplicar Presencia',
    clearPresence: 'Limpiar Presencia',
    clearAll: 'Limpiar Todos los Campos',
    quickPresets: 'Ajustes Rápidos',
    applyPreset: 'Aplicar Ajuste',
    livePreview: 'Vista Previa en Vivo',
    online: '● En Línea',
    offline: '● Desconectado',
    saveProfile: 'Guardar Perfil',
    newProfile: 'Nuevo Perfil',
    profileNamePlaceholder: 'Ingresa el nombre del perfil...',
    load: 'Cargar',
    delete: 'Eliminar',
    deleteConfirm: '¿Eliminar este perfil?',
    profileSaved: 'Perfil guardado.',
    profileLoaded: 'Perfil cargado.',
    startOnBoot: 'Iniciar al Iniciar Sesión de Windows',
    startOnBootDesc: 'Inicia Wicked RP automáticamente al iniciar sesión en Windows.',
    minimizeToTray: 'Minimizar a la Bandeja',
    minimizeToTrayDesc: 'Mantén Wicked RP ejecutándose en la bandeja del sistema al cerrar la ventana.',
    autoApply: 'Aplicar automáticamente al Inicio',
    autoApplyDesc: 'Restaura tu última presencia al iniciar Wicked RP.',
    defaultAppId: 'ID de Aplicación Predeterminada',
    defaultAppIdDesc: 'Crea uno en el Portal para Desarrolladores de Discord. Las imágenes personalizadas requieren una aplicación verificada.',
    language: 'Idioma',
    appearance: 'Apariencia',
    comingSoon: 'Próximamente',
    comingSoonDesc: 'Estado de bot de música, eventos de servidor, programador de ajustes, sincronización en la nube y detección automática de juegos planeados para v2.3.',
    uploadMedia: 'Subir Imagen/Video',
    uploadHint: 'JPG, PNG, GIF, WebP, MP4, WebM — máximo 25MB cada uno',
    allMedia: 'Todos los Medios',
    imagesOnly: 'Solo Imágenes',
    videosOnly: 'Solo Videos',
    useSelectedImage: 'Usar Imagen Seleccionada',
    noMedia: 'Sin medios aún',
    noMediaDesc: 'Sube imágenes o videos para usar en tu presencia.',
    about: 'Acerca de Wicked RP',
    help: 'Ayuda y Manual',
    discordServer: 'Servidor de Discord',
    github: 'GitHub',
    version: 'v2.6.0',
    settingsSaved: 'Configuración guardada.',
    presenceApplied: 'Presencia aplicada a Discord.',
    presenceCleared: 'Presencia limpiada.',
    presenceRestored: 'Última presencia restaurada.',
    presenceUpdated: 'Presencia actualizada.',
    pleaseEnterActivity: 'Por favor ingresa un nombre de actividad.',
    pleaseConfigureActivity: 'Por favor configura una actividad primero.',
    enterProfileName: 'Por favor ingresa un nombre de perfil.',
    failedToConnect: 'Error al conectar:',
    failedToDisconnect: 'Error al desconectar:',
    failedToInitialize: 'Error al inicializar:',
    mediaDeleted: 'Medio eliminado.',
    mediaUploaded: 'Medio subido correctamente.',
    aboutTitle: 'Acerca de Wicked RP',
    aboutDesc: 'Un gestor moderno y personalizable de Presencia de Discord. Remake rebranding de Custom RP.',
    aboutVersion: 'Version 2.6.0',
    aboutAuthor: 'Wicked Development',
    aboutLicense: 'Licencia MIT',
    aboutDiscord: 'Construido con Electron y discord-rpc',
    helpTitle: 'Ayuda y Manual',
    helpShortcuts: 'Atajos de Teclado',
    shortcutApply: 'Ctrl + Enter — Aplicar Presencia',
    shortcutClear: 'Esc — Limpiar Presencia',
    shortcutHelp: 'F1 — Abrir Ayuda',
    shortcutMedia: 'Ctrl + O — Abrir Gestor de Medios',
    shortcutSave: 'Ctrl + S — Guardar Perfil',
    helpSetup: 'Guía de Configuración',
    helpSetup1: '1. Crea una Aplicación de Discord en https://discord.com/developers/applications',
    helpSetup2: '2. Copia el ID de Aplicación y pégalo en Wicked RP',
    helpSetup3: '3. Haz clic en Conectar (asegúrate de que Discord de escritorio esté ejecutándose)',
    helpSetup4: '4. Configura tu presencia y haz clic en Aplicar Presencia',
    helpImages: 'Imágenes Personalizadas',
    helpImages1: 'Las imágenes requieren subirse a Portal para Desarrolladores de Discord → Presencia de Discord → Recursos de Arte',
    helpImages2: 'Copia el Nombre del recurso en el campo Clave de Imagen en Wicked RP',
    exportProfiles: 'Exportar Perfiles',
    importProfiles: 'Importar Perfiles',
    exportSuccess: 'Perfiles exportados correctamente.',
    importSuccess: 'Perfiles importados correctamente.',
    importInvalid: 'Archivo de importación inválido.',
    skip: 'Saltar',
    next: 'Siguiente',
    finish: 'Finalizar',
    general: 'General',
    discord: 'Discord',
    playing: 'Jugando',
    somethingAwesome: 'Haciendo algo increíble',
    welcomeTitle: 'Bienvenido a Wicked RP',
    welcomeDesc: 'Configuraremos tu Presencia de Discord en pocos pasos.',
    step1Title: 'Conectar a Discord',
    step1Desc: 'Ingresa tu ID de Aplicación de Discord para conectarte.',
    step1Hint: 'Obtén tu ID de Aplicación en el Portal para Desarrolladores de Discord.',
    step2Title: 'Elige tu Actividad',
    step2Desc: 'Elige qué estás haciendo y personaliza cómo aparece en Discord.',
    step3Title: '¡Listo!',
    step3Desc: 'Wicked RP está configurado. Tu presencia se restaurará automáticamente al iniciar.',
    gettingStarted: 'Comenzando',
    gettingStartedDesc: '¿Nuevo en Wicked RP? Sigue los pasos a continuación para configurar tu primera presencia.',
    step: 'Paso',
    of: 'de',
    invalidAppId: 'Ingresa un ID de Aplicación válido (18-19 dígitos).',
    invalidStartTime: 'Ingresa una hora de inicio válida (segundos Unix).',
    invalidEndTime: 'Ingresa una hora de fin válida (segundos Unix).',
    endBeforeStart: 'La hora de fin debe ser después de la hora de inicio.',
    copySuccess: '¡Copiado al portapapeles!',
    discordNotRunning: 'Discord de escritorio no está en ejecución. Inicia Discord primero.',
    testConnection: 'Probar Conexión',
    testing: 'Probando...',
    connectionTested: '¡Conexión exitosa!',
    activityTypes: {
      playing: 'Jugando',
      streaming: 'Transmitiendo',
      listening: 'Escuchando Música',
      watching: 'Viendo',
      competing: 'Competiendo',
    },
  },
  fr: {
    appName: 'Wicked RP',
    appTag: 'Présence Discord',
    presence: 'Présence',
    media: 'Gestionnaire de Média',
    profiles: 'Profils',
    settings: 'Paramètres',
    connected: 'Connecté à Discord',
    disconnected: 'Déconnecté',
    connect: 'Connecter',
    disconnect: 'Déconnecter',
    appIdLabel: 'ID Application',
    appIdPlaceholder: 'ex. 1573677093601017927',
    appIdCopyHint: 'Copier dans le presse-papiers',
    devPortalBtn: 'Portail Dev',
    devPortalTitle: 'Ouvrir le Portail Développeur Discord',
    devPortalDesc: 'Créez votre application Discord et uploadez des images personnalisées ici.',
    activityType: 'Type d\'Activité',
    activityName: 'Nom d\'Activité',
    activityNameReq: '*',
    details: 'Détails',
    detailsPlaceholder: 'Que faites-vous ?',
    overrideAppId: 'Remplacer ID App',
    startTime: 'Heure de Début (secondes Unix)',
    startTimeHint: 'Laissez vide pour commencer maintenant',
    endTime: 'Heure de Fin (secondes Unix)',
    endTimeHint: 'Affiche un compte à rebours quand défini',
    largeImageKey: 'Clé Image Grande',
    largeImageHint: 'Sélectionnez depuis le Gestionnaire de Média ou entrez une clé d\'asset Discord.',
    largeImageText: 'Texte Image Grande (survol)',
    smallImageKey: 'Clé Image Petite',
    smallImageHint: 'Petit badge dans le coin',
    smallImageText: 'Texte Image Petite',
    button1Label: 'Libellé Bouton 1',
    button1Url: 'URL Bouton 1',
    button2Label: 'Libellé Bouton 2',
    button2Url: 'URL Bouton 2',
    partySize: 'Taille Groupe',
    partyMax: 'Max Groupe',
    matchSecret: 'Clé Match',
    joinSecret: 'Clé Rejoindre',
    spectateSecret: 'Clé Spectateur',
    applyPresence: 'Appliquer Présence',
    clearPresence: 'Effacer Présence',
    clearAll: 'Effacer Tous les Champs',
    quickPresets: 'Préréglages Rapides',
    applyPreset: 'Appliquer Préréglage',
    livePreview: 'Aperçu en Direct',
    online: '● En Ligne',
    offline: '● Déconnecté',
    saveProfile: 'Enregistrer Profil',
    newProfile: 'Nouveau Profil',
    profileNamePlaceholder: 'Entrez le nom du profil...',
    load: 'Charger',
    delete: 'Supprimer',
    deleteConfirm: 'Supprimer ce profil ?',
    profileSaved: 'Profil enregistré.',
    profileLoaded: 'Profil chargé.',
    startOnBoot: 'Lancer au Démarrage Windows',
    startOnBootDesc: 'Lance Wicked RP automatiquement à l\'ouverture de session Windows.',
    minimizeToTray: 'Réduire dans le Plateau',
    minimizeToTrayDesc: 'Garde Wicked RP en cours d\'exécution dans le plateau système quand vous fermez la fenêtre.',
    autoApply: 'Appliquer automatiquement au Démarrage',
    autoApplyDesc: 'Restaure votre dernière présence au démarrage de Wicked RP.',
    defaultAppId: 'ID Application Par Défaut',
    defaultAppIdDesc: 'Créez-en un sur le Portail Développeur Discord. Les images personnalisées nécessitent une application vérifiée.',
    language: 'Langue',
    appearance: 'Apparence',
    comingSoon: 'Bientôt',
    comingSoonDesc: 'État du bot musique, événements serveur, planificateur de préréglages, synchronisation cloud et détection automatique de jeux prévus pour v2.3.',
    uploadMedia: 'Télécharger Image/Vidéo',
    uploadHint: 'JPG, PNG, GIF, WebP, MP4, WebM — max 25Mo chacun',
    allMedia: 'Tous les Médias',
    imagesOnly: 'Images Seulement',
    videosOnly: 'Vidéos Seulement',
    useSelectedImage: 'Utiliser Image Sélectionnée',
    noMedia: 'Aucun média',
    noMediaDesc: 'Téléchargez des images ou vidéos à utiliser dans votre présence.',
    about: 'À propos de Wicked RP',
    help: 'Aide & Manuel',
    discordServer: 'Serveur Discord',
    github: 'GitHub',
    version: 'v2.6.0',
    settingsSaved: 'Paramètres enregistrés.',
    presenceApplied: 'Présence appliquée à Discord.',
    presenceCleared: 'Présence effacée.',
    presenceRestored: 'Dernière présence restaurée.',
    presenceUpdated: 'Présence mise à jour.',
    pleaseEnterActivity: 'Veuillez entrer un nom d\'activité.',
    pleaseConfigureActivity: 'Veuillez configurer une activité d\'abord.',
    enterProfileName: 'Veuillez entrer un nom de profil.',
    failedToConnect: 'Échec de connexion :',
    failedToDisconnect: 'Échec de déconnexion :',
    failedToInitialize: 'Échec d\'initialisation :',
    mediaDeleted: 'Média supprimé.',
    mediaUploaded: 'Média téléchargé avec succès.',
    aboutTitle: 'À propos de Wicked RP',
    aboutDesc: 'Un gestionnaire moderne et personnalisable de Présence Discord. Remake rebrandé de Custom RP.',
    aboutVersion: 'Version 2.6.0',
    aboutAuthor: 'Wicked Development',
    aboutLicense: 'Licence MIT',
    aboutDiscord: 'Construit avec Electron et discord-rpc',
    helpTitle: 'Aide & Manuel',
    helpShortcuts: 'Raccourcis Clavier',
    shortcutApply: 'Ctrl + Entrée — Appliquer Présence',
    shortcutClear: 'Eff — Effacer Présence',
    shortcutHelp: 'F1 — Ouvrir l\'Aide',
    shortcutMedia: 'Ctrl + O — Ouvrir Gestionnaire de Média',
    shortcutSave: 'Ctrl + S — Enregistrer Profil',
    helpSetup: 'Guide de Configuration',
    helpSetup1: '1. Créez une Application Discord sur https://discord.com/developers/applications',
    helpSetup2: '2. Copiez l\'ID Application et collez-le dans Wicked RP',
    helpSetup3: '3. Cliquez sur Connecter (assurez-vous que Discord bureau est en cours)',
    helpSetup4: '4. Configurez votre présence et cliquez sur Appliquer Présence',
    helpImages: 'Images Personnalisées',
    helpImages1: 'Les images nécessitent un téléchargement sur Portail Développeur Discord → Présence Discord → Assets Artistiques',
    helpImages2: 'Copiez le Nom de l\'asset dans le champ Clé Image de Wicked RP',
    exportProfiles: 'Exporter Profils',
    importProfiles: 'Importer Profils',
    exportSuccess: 'Profils exportés avec succès.',
    importSuccess: 'Profils importés avec succès.',
    importInvalid: 'Fichier d\'importation invalide.',
    skip: 'Passer',
    next: 'Suivant',
    finish: 'Terminer',
    general: 'Général',
    discord: 'Discord',
    playing: 'En train de jouer',
    somethingAwesome: 'Faisant quelque chose d\'incroyable',
    welcomeTitle: 'Bienvenue sur Wicked RP',
    welcomeDesc: 'Configurons votre Présence Discord en quelques étapes.',
    step1Title: 'Se connecter à Discord',
    step1Desc: 'Entrez votre ID Application Discord pour vous connecter.',
    step1Hint: 'Obtenez votre ID Application sur le Portail Développeur Discord.',
    step2Title: 'Choisissez votre Activité',
    step2Desc: 'Choisissez ce que vous faites et personnalisez son apparence sur Discord.',
    step3Title: 'C\'est prêt !',
    step3Desc: 'Wicked RP est configuré. Votre présence se restaurera automatiquement au démarrage.',
    gettingStarted: 'Bien démarrer',
    gettingStartedDesc: 'Nouveau sur Wicked RP ? Suivez les étapes ci-dessous pour configurer votre première présence.',
    step: 'Étape',
    of: 'sur',
    invalidAppId: 'Veuillez entrer un ID Application valide (18-19 chiffres).',
    invalidStartTime: 'Veuillez entrer une heure de début valide (secondes Unix).',
    invalidEndTime: 'Veuillez entrer une heure de fin valide (secondes Unix).',
    endBeforeStart: 'L\'heure de fin doit être après l\'heure de début.',
    copySuccess: 'Copié dans le presse-papiers !',
    discordNotRunning: 'Discord bureau n\'est pas en cours d\'exécution. Lancez Discord d\'abord.',
    testConnection: 'Tester la Connexion',
    testing: 'Test en cours...',
    connectionTested: 'Connexion réussie !',
    activityTypes: {
      playing: 'En train de jouer',
      streaming: 'En streaming',
      listening: 'En train d\'écouter de la musique',
      watching: 'En train de regarder',
      competing: 'En compétition',
    },
  },
  de: {
    appName: 'Wicked RP',
    appTag: 'Discord Anwesenheit',
    presence: 'Anwesenheit',
    media: 'Medien-Manager',
    profiles: 'Profile',
    settings: 'Einstellungen',
    connected: 'Mit Discord verbunden',
    disconnected: 'Getrennt',
    connect: 'Verbinden',
    disconnect: 'Trennen',
    appIdLabel: 'Anwendungs-ID',
    appIdPlaceholder: 'z. B. 1573677093601017927',
    appIdCopyHint: 'In Zwischenkopiere',
    devPortalBtn: 'Dev-Portal',
    devPortalTitle: 'Discord-Entwicklerportal öffnen',
    devPortalDesc: 'Erstelle deine Discord-Anwendung und lade benutzerdefinierte Bilder hier hoch.',
    activityType: 'Aktivitätstyp',
    activityName: 'Aktivitätsname',
    activityNameReq: '*',
    details: 'Details',
    detailsPlaceholder: 'Was machst du?',
    overrideAppId: 'App-ID überschreiben',
    startTime: 'Startzeit (Unix-Sekunden)',
    startTimeHint: 'Leer lassen, um jetzt zu starten',
    endTime: 'Endzeit (Unix-Sekunden)',
    endTimeHint: 'Zeigt einen Countdown an, wenn gesetzt',
    largeImageKey: 'Großer Bildschlüssel',
    largeImageHint: 'Aus Medien-Manager auswählen oder Discord-Asset-Schlüssel eingeben.',
    largeImageText: 'Großes Bild-Hover-Text',
    smallImageKey: 'Kleiner Bildschlüssel',
    smallImageHint: 'Kleines Abzeichen in der Ecke',
    smallImageText: 'Kleines Bild-Hover-Text',
    button1Label: 'Beschriftung Schaltfläche 1',
    button1Url: 'URL Schaltfläche 1',
    button2Label: 'Beschriftung Schaltfläche 2',
    button2Url: 'URL Schaltfläche 2',
    partySize: 'Gruppengröße',
    partyMax: 'Gruppen-Maximum',
    matchSecret: 'Match-Geheimnis',
    joinSecret: 'Beitreten-Geheimnis',
    spectateSecret: 'Zuschauen-Geheimnis',
    applyPresence: 'Anwesenheit anwenden',
    clearPresence: 'Anwesenheit löschen',
    clearAll: 'Alle Felder löschen',
    quickPresets: 'Schnellvoreinstellungen',
    applyPreset: 'Voreinstellung anwenden',
    livePreview: 'Live-Vorschau',
    online: '● Online',
    offline: '● Offline',
    saveProfile: 'Profil speichern',
    newProfile: 'Neues Profil',
    profileNamePlaceholder: 'Profilnamen eingeben...',
    load: 'Laden',
    delete: 'Löschen',
    deleteConfirm: 'Dieses Profil löschen?',
    profileSaved: 'Profil gespeichert.',
    profileLoaded: 'Profil geladen.',
    startOnBoot: 'Beim Windows-Login starten',
    startOnBootDesc: 'Wicked RP automatisch starten, wenn du dich bei Windows anmeldest.',
    minimizeToTray: 'In die Leiste minimieren',
    minimizeToTrayDesc: 'Wicked RP im System-Tray laufen lassen, wenn du das Fenster schließt.',
    autoApply: 'Beim Start automatisch anwenden',
    autoApplyDesc: 'Letzte Anwesenheit beim Start von Wicked RP wiederherstellen.',
    defaultAppId: 'Standard-Anwendungs-ID',
    defaultAppIdDesc: 'Erstelle eine im Discord-Entwicklerportal. Benutzerdefinierte Bilder erfordern eine verifizierte App.',
    language: 'Sprache',
    appearance: 'Erscheinungsbild',
    comingSoon: 'Demnächst',
    comingSoonDesc: 'Musik-Bot-Status, Server-Events, Voreinigstellungsplaner, Cloud-Sync und Spielerkennung geplant für v2.3.',
    uploadMedia: 'Bild/Video hochladen',
    uploadHint: 'JPG, PNG, GIF, WebP, MP4, WebM — max. 25MB pro Datei',
    allMedia: 'Alle Medien',
    imagesOnly: 'Nur Bilder',
    videosOnly: 'Nur Videos',
    useSelectedImage: 'Ausgewähltes Bild verwenden',
    noMedia: 'Noch keine Medien',
    noMediaDesc: 'Lade Bilder oder Videos hoch, um sie in deiner Anwesenheit zu verwenden.',
    about: 'Über Wicked RP',
    help: 'Hilfe & Handbuch',
    discordServer: 'Discord-Server',
    github: 'GitHub',
    version: 'v2.6.0',
    settingsSaved: 'Einstellungen gespeichert.',
    presenceApplied: 'Anwesenheit auf Discord angewendet.',
    presenceCleared: 'Anwesenheit gelöscht.',
    presenceRestored: 'Letzte Anwesenheit wiederhergestellt.',
    presenceUpdated: 'Anwesenheit aktualisiert.',
    pleaseEnterActivity: 'Bitte gib einen Aktivitätsnamen ein.',
    pleaseConfigureActivity: 'Bitte konfiguriere zuerst eine Aktivität.',
    enterProfileName: 'Bitte gib einen Profilnamen ein.',
    failedToConnect: 'Verbindung fehlgeschlagen:',
    failedToDisconnect: 'Trennen fehlgeschlagen:',
    failedToInitialize: 'Initialisierung fehlgeschlagen:',
    mediaDeleted: 'Medium gelöscht.',
    mediaUploaded: 'Medium erfolgreich hochgeladen.',
    aboutTitle: 'Über Wicked RP',
    aboutDesc: 'Ein moderner, anpassbarer Discord-Anwesenheitsmanager. Rebranding-Neuauflage von Custom RP.',
    aboutVersion: 'Version 2.6.0',
    aboutAuthor: 'Wicked Development',
    aboutLicense: 'MIT-Lizenz',
    aboutDiscord: 'Erstellt mit Electron und discord-rpc',
    helpTitle: 'Hilfe & Handbuch',
    helpShortcuts: 'Tastaturkürzel',
    shortcutApply: 'Strg + Enter — Anwesenheit anwenden',
    shortcutClear: 'Esc — Anwesenheit löschen',
    shortcutHelp: 'F1 — Hilfe öffnen',
    shortcutMedia: 'Strg + O — Medien-Manager öffnen',
    shortcutSave: 'Strg + S — Profil speichern',
    helpSetup: 'Einrichtungsanleitung',
    helpSetup1: '1. Erstelle eine Discord-Anwendung unter https://discord.com/developers/applications',
    helpSetup2: '2. Kopiere die Anwendungs-ID und füge sie in Wicked RP ein',
    helpSetup3: '3. Klicke auf Verbinden (stelle sicher, dass Discord Desktop läuft)',
    helpSetup4: '4. Konfiguriere deine Anwesenheit und klicke auf Anwesenheit anwenden',
    helpImages: 'Benutzerdefinierte Bilder',
    helpImages1: 'Bilder erfordern Upload im Discord-Entwicklerportal → Anwesenheit → Bild-Assets',
    helpImages2: 'Kopiere den Asset-Namen in das Feld Bildschlüssel in Wicked RP',
    exportProfiles: 'Profile exportieren',
    importProfiles: 'Profile importieren',
    exportSuccess: 'Profile erfolgreich exportiert.',
    importSuccess: 'Profile erfolgreich importiert.',
    importInvalid: 'Ungültige Importdatei.',
    skip: 'Überspringen',
    next: 'Weiter',
    finish: 'Fertigstellen',
    general: 'Allgemein',
    discord: 'Discord',
    playing: 'Spielt',
    somethingAwesome: 'Macht etwas Tolles',
    welcomeTitle: 'Willkommen bei Wicked RP',
    welcomeDesc: 'Richten wir deine Discord-Anwesenheit in wenigen Schritten ein.',
    step1Title: 'Mit Discord verbinden',
    step1Desc: 'Gib deine Discord-Anwendungs-ID ein, um dich zu verbinden.',
    step1Hint: 'Erhalte deine Anwendungs-ID im Discord-Entwicklerportal.',
    step2Title: 'Aktivität wählen',
    step2Desc: 'Wähle aus, was du tust, und passe an, wie es auf Discord erscheint.',
    step3Title: 'Fertig!',
    step3Desc: 'Wicked RP ist konfiguriert. Deine Anwesenheit wird beim Start automatisch wiederhergestellt.',
    gettingStarted: 'Erste Schritte',
    gettingStartedDesc: 'Neu bei Wicked RP? Folge den unten stehenden Schritten, um deine erste Präsenz zu konfigurieren.',
    step: 'Schritt',
    of: 'von',
    invalidAppId: 'Bitte gib eine gültige Anwendungs-ID ein (18-19 Ziffern).',
    invalidStartTime: 'Bitte gib eine gültige Startzeit ein (Unix-Sekunden).',
    invalidEndTime: 'Bitte gib eine gültige Endzeit ein (Unix-Sekunden).',
    endBeforeStart: 'Die Endzeit muss nach der Startzeit liegen.',
    copySuccess: 'In Zwischenkopiere!',
    discordNotRunning: 'Discord-Desktop wird nicht ausgeführt. Starte Discord zuerst.',
    testConnection: 'Verbindung testen',
    testing: 'Verbindung wird getestet...',
    connectionTested: 'Verbindung erfolgreich!',
    activityTypes: {
      playing: 'Spielt',
      streaming: 'Streamt',
      listening: 'Hört Musik',
      watching: 'Schaut',
      competing: 'Wettstreitet',
    },
  },
  pt:{presence:'Presença',media:'Mídia',profiles:'Perfis',settings:'Configurações',connected:'Conectado ao Discord',disconnected:'Desconectado',connect:'Conectar',disconnect:'Desconectar',applyPresence:'Aplicar presença',clearPresence:'Limpar presença',language:'Idioma',appearance:'Aparência',saveProfile:'Salvar perfil',delete:'Excluir',load:'Carregar'},
  it:{presence:'Presenza',media:'Media',profiles:'Profili',settings:'Impostazioni',connected:'Connesso a Discord',disconnected:'Disconnesso',connect:'Connetti',disconnect:'Disconnetti',applyPresence:'Applica presenza',clearPresence:'Cancella presenza',language:'Lingua',appearance:'Aspetto',saveProfile:'Salva profilo',delete:'Elimina',load:'Carica'},
  nl:{presence:'Aanwezigheid',media:'Media',profiles:'Profielen',settings:'Instellingen',connected:'Verbonden met Discord',disconnected:'Niet verbonden',connect:'Verbinden',disconnect:'Verbreken',applyPresence:'Aanwezigheid toepassen',clearPresence:'Aanwezigheid wissen',language:'Taal',appearance:'Uiterlijk',saveProfile:'Profiel opslaan',delete:'Verwijderen',load:'Laden'},
  pl:{presence:'Obecność',media:'Media',profiles:'Profile',settings:'Ustawienia',connected:'Połączono z Discordem',disconnected:'Rozłączono',connect:'Połącz',disconnect:'Rozłącz',applyPresence:'Zastosuj obecność',clearPresence:'Wyczyść obecność',language:'Język',appearance:'Wygląd',saveProfile:'Zapisz profil',delete:'Usuń',load:'Wczytaj'},
  ja:{presence:'プレゼンス',media:'メディア',profiles:'プロフィール',settings:'設定',connected:'Discordに接続済み',disconnected:'未接続',connect:'接続',disconnect:'切断',applyPresence:'プレゼンスを適用',clearPresence:'プレゼンスをクリア',language:'言語',appearance:'外観',saveProfile:'プロフィールを保存',delete:'削除',load:'読み込む'},
  ko:{presence:'상태',media:'미디어',profiles:'프로필',settings:'설정',connected:'Discord에 연결됨',disconnected:'연결 끊김',connect:'연결',disconnect:'연결 해제',applyPresence:'상태 적용',clearPresence:'상태 지우기',language:'언어',appearance:'모양',saveProfile:'프로필 저장',delete:'삭제',load:'불러오기'},
  zh:{presence:'状态',media:'媒体',profiles:'配置文件',settings:'设置',connected:'已连接 Discord',disconnected:'未连接',connect:'连接',disconnect:'断开',applyPresence:'应用状态',clearPresence:'清除状态',language:'语言',appearance:'外观',saveProfile:'保存配置',delete:'删除',load:'加载'},
  ru:{presence:'Статус',media:'Медиа',profiles:'Профили',settings:'Настройки',connected:'Подключено к Discord',disconnected:'Отключено',connect:'Подключить',disconnect:'Отключить',applyPresence:'Применить статус',clearPresence:'Очистить статус',language:'Язык',appearance:'Внешний вид',saveProfile:'Сохранить профиль',delete:'Удалить',load:'Загрузить'},
  tr:{presence:'Durum',media:'Medya',profiles:'Profiller',settings:'Ayarlar',connected:"Discord'a bağlı",disconnected:'Bağlantı yok',connect:'Bağlan',disconnect:'Bağlantıyı kes',applyPresence:'Durumu uygula',clearPresence:'Durumu temizle',language:'Dil',appearance:'Görünüm',saveProfile:'Profili kaydet',delete:'Sil',load:'Yükle'},
  ar:{presence:'الحالة',media:'الوسائط',profiles:'الملفات',settings:'الإعدادات',connected:'متصل بـ Discord',disconnected:'غير متصل',connect:'اتصال',disconnect:'قطع الاتصال',applyPresence:'تطبيق الحالة',clearPresence:'مسح الحالة',language:'اللغة',appearance:'المظهر',saveProfile:'حفظ الملف',delete:'حذف',load:'تحميل'},
  hi:{presence:'उपस्थिति',media:'मीडिया',profiles:'प्रोफ़ाइल',settings:'सेटिंग्स',connected:'Discord से जुड़ा है',disconnected:'डिस्कनेक्ट',connect:'कनेक्ट करें',disconnect:'डिस्कनेक्ट करें',applyPresence:'उपस्थिति लागू करें',clearPresence:'उपस्थिति साफ़ करें',language:'भाषा',appearance:'दिखावट',saveProfile:'प्रोफ़ाइल सहेजें',delete:'हटाएं',load:'लोड करें'},
};

// ---------------------------------------------------------------- i18n state
let currentLang = 'en';
function t(key) {
  return TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]
    ? TRANSLATIONS[currentLang][key]
    : TRANSLATIONS.en[key] || key;
}

function setLang(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
  applyTranslations();
  showToast(t('settingsSaved'), 'info');
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.placeholder = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    el.title = t(key);
  });
  document.title = `${t('appName')} — ${t('appTag')}`;
}

// ---------------------------------------------------------------- DOM refs
const els = {
  // Sidebar
  statusDot: document.getElementById('status-dot'),
  statusText: document.getElementById('status-text'),
  discordAppId: document.getElementById('discord-app-id'),
  btnConnect: document.getElementById('btn-connect'),
  btnDisconnect: document.getElementById('btn-disconnect'),
  btnReconnect: document.getElementById('btn-reconnect'),
  btnCopyAppId: document.getElementById('btn-copy-app-id'),
  btnDevPortal: document.getElementById('btn-dev-portal'),
  btnTestConnection: document.getElementById('btn-test-connection'),
  btnCopyImageKey: document.getElementById('btn-copy-image-key'),
  mediaSearch: document.getElementById('media-search'),
  profileSearch: document.getElementById('profile-search'),
  btnClearAll: document.getElementById('btn-clear-all'),
  navItems: document.querySelectorAll('.nav-item'),
  views: document.querySelectorAll('.view'),

  // Presence form
  activityTypeSelect: document.getElementById('activity-type-select'),
  fieldDetails: document.getElementById('field-details'),
  fieldState: document.getElementById('field-state'),
  fieldAppId: document.getElementById('field-app-id'),
  fieldStreamUrl: document.getElementById('field-stream-url'),
  fieldStart: document.getElementById('field-start'),
  fieldEnd: document.getElementById('field-end'),
  fieldLargeImage: document.getElementById('field-large-image'),
  fieldLargeText: document.getElementById('field-large-text'),
  fieldSmallImage: document.getElementById('field-small-image'),
  fieldSmallText: document.getElementById('field-small-text'),
  fieldBtn1Label: document.getElementById('field-btn1-label'),
  fieldBtn1Url: document.getElementById('field-btn1-url'),
  fieldBtn2Label: document.getElementById('field-btn2-label'),
  fieldBtn2Url: document.getElementById('field-btn2-url'),
  fieldPartySize: document.getElementById('field-party-size'),
  fieldPartyMax: document.getElementById('field-party-max'),
  fieldMatchSecret: document.getElementById('field-match-secret'),
  fieldJoinSecret: document.getElementById('field-join-secret'),
  fieldSpectateSecret: document.getElementById('field-spectate-secret'),
  btnApply: document.getElementById('btn-apply'),
  btnApplyForm: document.getElementById('btn-apply-form'),
  btnClear: document.getElementById('btn-clear'),
  btnClearForm: document.getElementById('btn-clear-form'),

  // Preview
  previewName: document.getElementById('preview-name'),
  previewDetails: document.getElementById('preview-details'),
  previewState: document.getElementById('preview-state'),
  previewMeta: document.getElementById('preview-meta'),
  previewImage: document.getElementById('preview-image'),
  previewButtons: document.getElementById('preview-buttons'),
  previewStatusBadge: document.getElementById('status-badge'),

  // Media Manager
  mediaUpload: document.getElementById('media-upload'),
  mediaList: document.getElementById('media-list'),
  mediaEmpty: document.getElementById('media-empty'),
  mediaTypeFilter: document.getElementById('media-type-filter'),
  useMediaBtn: document.getElementById('use-media-btn'),

  // Profiles
  profileName: document.getElementById('profile-name'),
  btnNewProfile: document.getElementById('btn-new-profile'),
  btnSaveProfile: document.getElementById('btn-save-profile'),
  profilesList: document.getElementById('profiles-list'),
  emptyProfiles: document.getElementById('empty-profiles'),
  btnExportProfiles: document.getElementById('btn-export-profiles'),
  btnImportProfiles: document.getElementById('btn-import-profiles'),
  importFile: document.getElementById('import-file'),

  // Settings
  settingStartOnBoot: document.getElementById('setting-start-on-boot'),
  settingMinimizeToTray: document.getElementById('setting-minimize-to-tray'),
  settingAutoApply: document.getElementById('setting-auto-apply'),
  settingAppId: document.getElementById('setting-app-id'),
  settingLang: document.getElementById('setting-lang'),
  settingTheme: document.getElementById('setting-theme'),
  btnSaveSettings: document.getElementById('btn-save-settings'),
  themeCards: document.querySelectorAll('.theme-card'),

  // Automations
  autoGameToggle: document.getElementById('auto-game-toggle'),
  autoIdleToggle: document.getElementById('auto-idle-toggle'),
  autoMediaToggle: document.getElementById('auto-media-toggle'),
  autoIdleMin: document.getElementById('auto-idle-min'),
  autoIdleDetails: document.getElementById('auto-idle-details'),
  autoIdleState: document.getElementById('auto-idle-state'),
  autoMediaTemplate: document.getElementById('auto-media-template'),
  autoMediaShareToggle: document.getElementById('auto-media-share-toggle'),
  autoMediaAppMode: document.getElementById('auto-media-app-mode'),
  autoMediaAppList: document.getElementById('auto-media-app-list'),
  autoMediaPausedToggle: document.getElementById('auto-media-paused-toggle'),
  autoMediaLyricsToggle: document.getElementById('auto-media-lyrics-toggle'),
  autoMediaStickyToggle: document.getElementById('auto-media-sticky-toggle'),
  autoMediaStickyMin: document.getElementById('auto-media-sticky-min'),
  autoMediaPodcastMode: document.getElementById('auto-media-podcast-mode'),
  autoMediaExclude: document.getElementById('auto-media-exclude'),
  autoMediaOverrides: document.getElementById('auto-media-overrides'),
  autoMediaCoverToggle: document.getElementById('auto-media-cover-toggle'),
  autoMediaArtworkToggle: document.getElementById('auto-media-artwork-toggle'),
  autoMediaArtwork: document.getElementById('auto-media-artwork'),
  autoSchedulerToggle: document.getElementById('auto-scheduler-toggle'),
  autoSchedulerMin: document.getElementById('auto-scheduler-min'),
  autoWeatherToggle: document.getElementById('auto-weather-toggle'),
  autoWeatherLat: document.getElementById('auto-weather-lat'),
  autoWeatherLon: document.getElementById('auto-weather-lon'),
  autoWeatherTemplate: document.getElementById('auto-weather-template'),
  autoStatsToggle: document.getElementById('auto-stats-toggle'),
  autoStatsTemplate: document.getElementById('auto-stats-template'),
  autoSchedTimeToggle: document.getElementById('auto-schedtime-toggle'),
  scheduleRulesList: document.getElementById('schedule-rules-list'),
  autoRotationToggle: document.getElementById('auto-rotation-toggle'),
  autoRotationMin: document.getElementById('auto-rotation-min'),
  autoRotationMessages: document.getElementById('auto-rotation-messages'),
  autoBatteryToggle: document.getElementById('auto-battery-toggle'),
  autoBatteryTemplate: document.getElementById('auto-battery-template'),
  autoBreakToggle: document.getElementById('auto-break-toggle'),
  autoBreakHours: document.getElementById('auto-break-hours'),
  autoActiveAppToggle: document.getElementById('auto-activeapp-toggle'),
  autoActiveAppTemplate: document.getElementById('auto-activeapp-template'),
  autoActiveAppTitle: document.getElementById('auto-activeapp-title'),
  pomodoroWork: document.getElementById('pomodoro-work'),
  pomodoroBreak: document.getElementById('pomodoro-break'),
  pomodoroCycles: document.getElementById('pomodoro-cycles'),
  pomodoroStatusBox: document.getElementById('pomodoro-status-box'),
  pomodoroPhase: document.getElementById('pomodoro-phase'),
  pomodoroCountdown: document.getElementById('pomodoro-countdown'),
  pomodoroCycle: document.getElementById('pomodoro-cycle'),
  gameRulesList: document.getElementById('game-rules-list'),
  gameRuleProcess: document.getElementById('game-rule-process'),
  gameRuleName: document.getElementById('game-rule-name'),
  gameRuleState: document.getElementById('game-rule-state'),
  gameRuleImage: document.getElementById('game-rule-image'),

  // Modals
  aboutModal: document.getElementById('about-modal'),
  helpModal: document.getElementById('help-modal'),
  firstRunModal: document.getElementById('first-run-modal'),
  btnAbout: document.getElementById('btn-about'),
  btnHelp: document.getElementById('btn-help'),
  btnCloseAbout: document.getElementById('btn-close-about'),
  btnCloseHelp: document.getElementById('btn-close-help'),
  btnCloseFirstRun: document.getElementById('btn-close-first-run'),
  btnFirstRunNext: document.getElementById('btn-first-run-next'),
  btnFirstRunSkip: document.getElementById('btn-first-run-skip'),
  firstRunStep: document.getElementById('first-run-step'),
  firstRunAppId: document.getElementById('first-run-app-id'),
  firstRunConnect: document.getElementById('first-run-connect'),

  // Getting started
  gettingStartedCard: document.getElementById('getting-started-card'),
};

// ---------------------------------------------------------------- state
let profiles = [];
let activeProfileId = null;
let rpcConnected = false;
let autoApplyPending = false;
let mediaList = [];
let selectedMedia = null;
let presets = [];
let currentTheme = 'dark';
let firstRunStep = 1;
let firstRunTotal = 3;
let gettingStartedStep = 1;
let gettingStartedTotal = 3;
let discordInstances = []; // detected Discord installations
let connectedInstances = []; // currently connected Discord instances
let selectedDiscordType = 'discord'; // primary Discord type
let selectedDiscordTypes = ['discord']; // multi-select: presence targets
let accountSync = null;

// ---------------------------------------------------------------- translations init
function initTranslations() {
  if (els.settingLang) {
    els.settingLang.addEventListener('change', (e) => {
      setLang(e.target.value);
      saveSettings({ language: e.target.value });
    });
  }
}

// ---------------------------------------------------------------- navigation
function showView(viewId) {
  els.views.forEach((v) => v.classList.add('hidden'));
  const view = document.getElementById(viewId.startsWith('view-')?viewId:'view-'+viewId);
  if (view) view.classList.remove('hidden');

  els.navItems.forEach((item) => {
    item.classList.toggle('active', item.dataset.view === viewId);
  });
}

els.navItems.forEach((item) => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    showView(item.dataset.view);
    if (item.dataset.view === 'media') loadMedia();
    if (item.dataset.view === 'history') loadHistory();
  });
});

wickedRP.onNavigateTo((view) => {
  showView(view);
  if (view === 'media') loadMedia();
});

// Live Discord instance monitoring (main polls every 5s)
wickedRP.onDiscordInstances((data) => {
  if (data && data.running) {
    discordInstances = data.running.map((id) => {
      const names = { discord: 'Discord', discordptb: 'Discord PTB', discordcanary: 'Discord Canary', discorddevelopment: 'Discord Development' };
      return { id, name: names[id] || id, running: true };
    });
  }
  if (data && data.connected) connectedInstances = data.connected;
  if (data && data.sync) applyAccountSync(data.sync);
  renderDiscordInstances();
});

// ---------------------------------------------------------------- themes
function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.setAttribute('data-theme', theme);

  els.themeCards.forEach((card) => {
    card.classList.toggle('active', card.dataset.theme === theme);
  });

  // Custom accent color overrides the theme accent
  applyCustomAccent();
}

function applyCustomAccent() {
  try {
    const color = localStorage.getItem('wickedRP.accent');
    if (color && /^#[0-9a-fA-F]{6}$/.test(color)) {
      const root = document.documentElement;
      root.style.setProperty('--accent', color);
      // Lighten for hover (simple mix with white)
      const r = parseInt(color.slice(1, 3), 16), g = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
      const lighten = (c) => Math.min(255, Math.round(c + (255 - c) * 0.25));
      root.style.setProperty('--accent-hover', `rgb(${lighten(r)},${lighten(g)},${lighten(b)})`);
      root.style.setProperty('--accent-glow', `rgba(${r},${g},${b},0.4)`);
      root.style.setProperty('--border-focus', color);
    }
  } catch (e) { /* ignore */ }
}

function initThemes() {
  els.themeCards.forEach((card) => {
    card.addEventListener('click', () => {
      const theme = card.dataset.theme;
      applyTheme(theme);
      saveSettings({ theme });
    });
  });
}

// ---------------------------------------------------------------- modals
function openModal(modal) {
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
}

function closeModal(modal) {
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
}

els.btnAbout.addEventListener('click', () => openModal(els.aboutModal));
els.btnHelp.addEventListener('click', () => openModal(els.helpModal));
els.btnCloseAbout.addEventListener('click', () => closeModal(els.aboutModal));
els.btnCloseHelp.addEventListener('click', () => closeModal(els.helpModal));
els.btnCloseFirstRun.addEventListener('click', () => closeModal(els.firstRunModal));

[els.aboutModal, els.helpModal, els.firstRunModal].forEach((modal) => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal(modal);
  });
});

// ---------------------------------------------------------------- first-run wizard
function initFirstRun() {
  els.btnFirstRunNext.addEventListener('click', () => {
    if (firstRunStep < firstRunTotal) {
      firstRunStep++;
      updateFirstRunUI();
    } else {
      closeModal(els.firstRunModal);
      storeSettingsFlag('firstRunCompleted', true);
    }
  });

  els.btnFirstRunSkip.addEventListener('click', () => {
    closeModal(els.firstRunModal);
    storeSettingsFlag('firstRunCompleted', true);
  });

  els.firstRunConnect.addEventListener('click', async () => {
    const appId = els.firstRunAppId.value.trim() || DEFAULT_APP_ID;
    try {
      await wickedRP.connectDiscord({discordType:selectedDiscordType,appId}); await saveSettings({discordAppId:appId});
      els.firstRunConnect.textContent = t('connected');
      els.firstRunConnect.disabled = true;
      showToast('Connected to Discord!', 'success');
    } catch (err) {
      showToast(t('failedToConnect') + ' ' + err.message, 'error');
    }
  });
}

function updateFirstRunUI() {
  const stepEls = document.querySelectorAll('.first-run-step');
  stepEls.forEach((el, idx) => {
    el.classList.toggle('hidden', idx + 1 !== firstRunStep);
  });
  els.btnFirstRunNext.textContent = firstRunStep < firstRunTotal ? t('next') : t('finish');
  const counter = document.getElementById('first-run-counter');
  if (counter) counter.textContent = firstRunStep;
}

// ---------------------------------------------------------------- getting started card
function updateGettingStartedCard() {
  if (!els.gettingStartedCard) return;
  const stepEls = document.querySelectorAll('.gs-step');
  stepEls.forEach((el, idx) => {
    el.classList.toggle('gs-active', idx + 1 === gettingStartedStep);
    el.classList.toggle('gs-complete', idx + 1 < gettingStartedStep);
  });
}

function advanceGettingStarted() {
  if (gettingStartedStep < gettingStartedTotal) {
    gettingStartedStep++;
    updateGettingStartedCard();
  }
}

// ---------------------------------------------------------------- presence form
function readForm() {
  const buttons = [];
  if (els.fieldBtn1Label.value.trim() || els.fieldBtn1Url.value.trim()) {
    buttons.push({ label: els.fieldBtn1Label.value.trim(), url: els.fieldBtn1Url.value.trim() });
  }
  if (els.fieldBtn2Label.value.trim() || els.fieldBtn2Url.value.trim()) {
    buttons.push({ label: els.fieldBtn2Label.value.trim(), url: els.fieldBtn2Url.value.trim() });
  }

  const selectedType = ACTIVITY_TYPES.find((t) => t.id === els.activityTypeSelect.value);
  const activity = {
    details: els.fieldDetails.value.trim(),
    state: els.fieldState.value.trim(),
    type: selectedType ? selectedType.type : 0,
    streamUrl: els.fieldStreamUrl ? els.fieldStreamUrl.value.trim() : null,
    appId: els.fieldAppId.value.trim() || null,
    startTimestamp: els.fieldStart.value ? parseInt(els.fieldStart.value, 10) * 1000 : null,
    endTimestamp: els.fieldEnd.value ? parseInt(els.fieldEnd.value, 10) * 1000 : null,
    largeImageKey: els.fieldLargeImage.value.trim() || null,
    largeImageText: els.fieldLargeText.value.trim(),
    smallImageKey: els.fieldSmallImage.value.trim() || null,
    smallImageText: els.fieldSmallText.value.trim(),
    largeUrl: document.getElementById('field-large-url')?.value.trim() || null,
    smallUrl: document.getElementById('field-small-url')?.value.trim() || null,
    statusDisplayType: document.getElementById('field-status-display')?.value === '' ? null : Number(document.getElementById('field-status-display')?.value),
    detailsUrl: document.getElementById('field-details-url')?.value.trim() || null,
    stateUrl: document.getElementById('field-state-url')?.value.trim() || null,
    buttons,
  };

  if (els.fieldPartySize.value || els.fieldPartyMax.value) {
    activity.partySize = els.fieldPartySize.value ? parseInt(els.fieldPartySize.value, 10) : 0;
    activity.partyMax = els.fieldPartyMax.value ? parseInt(els.fieldPartyMax.value, 10) : 0;
  }
  if (els.fieldMatchSecret.value.trim()) activity.matchSecret = els.fieldMatchSecret.value.trim();
  if (els.fieldJoinSecret.value.trim()) activity.joinSecret = els.fieldJoinSecret.value.trim();
  if (els.fieldSpectateSecret.value.trim()) activity.spectateSecret = els.fieldSpectateSecret.value.trim();

  return activity;
}

function validateForm(activity) {
  if (activity.type===4 ? !(activity.state||activity.details) : !activity.details) return {valid:false,message:t('pleaseEnterActivity')};
  if (activity.type===1 && !/^https?:\/\//i.test(activity.streamUrl||'')) return {valid:false,message:'Streaming needs a valid http(s) URL.'};
  for(const b of activity.buttons||[]) if(!b.label||!/^https?:\/\//i.test(b.url||'')) return {valid:false,message:'Each button needs a label and valid http(s) URL.'};
  if((activity.partySize||activity.partyMax)&&(!activity.partyMax||activity.partySize>activity.partyMax)) return {valid:false,message:'Party size cannot exceed party max.'};
  if (activity.appId && !/^\d{17,20}$/.test(activity.appId)) {
    return { valid: false, message: t('invalidAppId') };
  }
  if (activity.startTimestamp && isNaN(activity.startTimestamp)) {
    return { valid: false, message: t('invalidStartTime') };
  }
  if (activity.endTimestamp && isNaN(activity.endTimestamp)) {
    return { valid: false, message: t('invalidEndTime') };
  }
  if (activity.startTimestamp && activity.endTimestamp && activity.endTimestamp <= activity.startTimestamp) {
    return { valid: false, message: t('endBeforeStart') };
  }
  return { valid: true, message: null };
}

function writeForm(activity={}) {
  const typeDef=ACTIVITY_TYPES.find(t=>t.type===activity.type)||ACTIVITY_TYPES[0];
  if(els.activityTypeSelect) els.activityTypeSelect.value=typeDef.id;
  if(els.fieldStreamUrl) els.fieldStreamUrl.value=activity.streamUrl||'';
  const sr=document.getElementById('stream-url-row'); if(sr) sr.style.display=activity.type===1?'':'none';
  els.fieldDetails.value = activity.details || '';
  els.fieldState.value = activity.state || '';
  els.fieldAppId.value = activity.appId || '';
  els.fieldStart.value = activity.startTimestamp ? Math.floor(activity.startTimestamp / 1000) : '';
  els.fieldEnd.value = activity.endTimestamp ? Math.floor(activity.endTimestamp / 1000) : '';
  els.fieldLargeImage.value = activity.largeImageKey || '';
  els.fieldLargeText.value = activity.largeImageText || '';
  els.fieldSmallImage.value = activity.smallImageKey || '';
  els.fieldSmallText.value = activity.smallImageText || '';
  els.fieldPartySize.value = activity.partySize || '';
  els.fieldPartyMax.value = activity.partyMax || '';
  els.fieldMatchSecret.value = activity.matchSecret || '';
  els.fieldJoinSecret.value = activity.joinSecret || '';
  els.fieldSpectateSecret.value = activity.spectateSecret || '';

  const setVal=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v||'';};
  setVal('field-large-url',activity.largeUrl);setVal('field-small-url',activity.smallUrl);
  setVal('field-details-url',activity.detailsUrl);setVal('field-state-url',activity.stateUrl);
  els.fieldBtn1Label.value=activity.buttons?.[0]?.label||''; els.fieldBtn1Url.value=activity.buttons?.[0]?.url||'';
  els.fieldBtn2Label.value=activity.buttons?.[1]?.label||''; els.fieldBtn2Url.value=activity.buttons?.[1]?.url||'';
}

// Discord activity type labels (uppercase, like Discord shows them)
const ACTIVITY_LABELS = {
  0: 'PLAYING A GAME',
  1: 'STREAMING',
  2: 'LISTENING TO',
  3: 'WATCHING',
  4: 'CUSTOM STATUS',
  5: 'COMPETING IN',
};

// Last activity shown — used by the 1-second live timer
let lastPreviewActivity = null;

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function renderPreviewElapsed() {
  const el = document.getElementById('preview-elapsed');
  if (!el || !lastPreviewActivity) return;
  const a = lastPreviewActivity;
  let text = '';
  const now = Date.now();
  if (a.startTimestamp && !a.endTimestamp) {
    text = `${formatDuration(now - a.startTimestamp)} elapsed`;
  } else if (!a.startTimestamp && a.endTimestamp) {
    text = `${formatDuration(a.endTimestamp - now)} left`;
  } else if (a.startTimestamp && a.endTimestamp) {
    text = `${formatDuration(now - a.startTimestamp)} elapsed • ${formatDuration(a.endTimestamp - now)} left`;
  }
  el.textContent = text;
  const bar = document.getElementById('preview-progress');
  const fill = document.getElementById('preview-progress-fill');
  if (bar && fill) {
    if (a.startTimestamp && a.endTimestamp && a.endTimestamp > a.startTimestamp) {
      bar.hidden = false;
      const frac = Math.min(1, Math.max(0, (now - a.startTimestamp) / (a.endTimestamp - a.startTimestamp)));
      fill.style.width = (frac * 100).toFixed(1) + '%';
    } else bar.hidden = true;
  }
  // Party size
  const partyEl = document.getElementById('preview-party');
  if (partyEl) {
    partyEl.textContent = a.partySize && a.partyMax ? `${a.partySize} of ${a.partyMax}` : '';
  }
}

function updatePreview(activity, connected) {
  lastPreviewActivity = activity;

  // Activity type label (like Discord: PLAYING A GAME / STREAMING / etc.)
  els.previewName.textContent = ACTIVITY_LABELS[activity.type] || 'PLAYING A GAME';

  // Custom status (type 4): render as a bubble, hide the activity layout
  const isCustom = activity.type === 4;
  const activityWrap = document.querySelector('.dprofile-activity');
  const imageBox = document.querySelector('.dprofile-imagebox');
  if (activityWrap && imageBox) {
    activityWrap.classList.toggle('custom-status-mode', isCustom);
    imageBox.style.display = isCustom ? 'none' : '';
  }

  // Details line = activity name, State line = state text
  if (isCustom) {
    els.previewDetails.textContent = activity.state || 'My custom status';
    els.previewDetails.classList.add('custom-bubble');
    els.previewState.textContent = '';
  } else {
    els.previewDetails.classList.remove('custom-bubble');
    els.previewDetails.textContent = activity.details || '—';
    els.previewState.textContent = activity.state || '';
  }

  // Small image badge
  const smallImg = document.getElementById('preview-smallimage');
  if (smallImg) {
    if (activity.smallImageKey) {
      const sm = mediaList.find((m) => m.name === activity.smallImageKey || m.path === activity.smallImageKey);
      const url = sm ? sm.url : (/^https?:\/\//.test(activity.smallImageKey)?activity.smallImageKey:`https://cdn.discordapp.com/app-assets/${activity.appId || els.discordAppId.value || '0'}/${activity.smallImageKey}.png`);
      smallImg.classList.add('has-image');
      smallImg.style.backgroundImage = `url('${url}')`;
      if (activity.smallImageText) smallImg.title = activity.smallImageText;
    } else {
      smallImg.classList.remove('has-image');
      smallImg.style.backgroundImage = '';
    }
  }

  // Large image — probe the URL; if it 404s (asset not uploaded to Discord), show the key name instead of a broken image
  const imgKey = activity.largeImageKey;
  if (imgKey) {
    const mediaItem = mediaList.find((m) => m.name === imgKey || m.path === imgKey);
    const url = mediaItem && mediaItem.isImage ? mediaItem.url
      : (/^https?:\/\//.test(imgKey) ? imgKey : `https://cdn.discordapp.com/app-assets/${activity.appId || els.discordAppId.value || '0'}/${imgKey}.png`);
    els.previewImage.classList.add('has-image');
    els.previewImage.style.backgroundImage = `url('${url}')`;
    els.previewImage.innerHTML = '';
    els.previewImage.title = activity.largeImageText || imgKey;
    if (!mediaItem && !/^https?:\/\//.test(imgKey)) {
      const probe = new Image();
      probe.onerror = () => {
        // Only fall back if this key is still what's displayed
        if (els.previewImage.style.backgroundImage.includes(encodeURIComponent(imgKey)) || els.previewImage.style.backgroundImage.includes(imgKey)) {
          els.previewImage.classList.remove('has-image');
          els.previewImage.style.backgroundImage = '';
          els.previewImage.innerHTML = `<div class="img-key-fallback"><b>${escapeHtml(imgKey)}</b><span>Not uploaded to Discord yet — use "Upload GIF/Images to Discord"</span></div>`;
        }
      };
      probe.src = url;
    }
  } else {
    els.previewImage.classList.remove('has-image');
    els.previewImage.style.backgroundImage = '';
    els.previewImage.innerHTML = '<div class="image-placeholder">?</div>';
    els.previewImage.title = '';
  }

  // Buttons (Discord-style pills)
  els.previewButtons.innerHTML = '';
  if (activity.buttons && activity.buttons.length > 0) {
    activity.buttons.forEach((b) => {
      const btn = document.createElement('span');
      btn.className = 'preview-btn';
      btn.textContent = b.label;
      btn.title = b.url || '';
      els.previewButtons.appendChild(btn);
    });
  }

  // Connected account name on the profile card
  const acctEl = document.getElementById('dprofile-account');
  if (acctEl) {
    const stored = localStorage.getItem('wickedRP.account') || '@wickedmenu';
    acctEl.textContent = stored;
  }

  // Compact member-list / DM views stay live too
  const compactLine = document.getElementById('preview-compact-line');
  if (compactLine) {
    const labels = {0:'Playing',1:'Streaming',2:'Listening to',3:'Watching',4:'',5:'Competing in'};
    compactLine.textContent = activity.type === 4
      ? (activity.state || '')
      : [labels[activity.type], activity.details].filter(Boolean).join(' ');
    const compactName = document.getElementById('preview-compact-name');
    if (compactName) compactName.textContent =
      document.getElementById('dprofile-displayname')?.textContent || 'Your Name';
  }
  // Flash what just changed so live edits are obvious
  [els.previewDetails, els.previewState].forEach((node) => {
    if (!node) return;
    const prev = node.dataset.lastText;
    if (prev !== undefined && prev !== node.textContent) {
      node.classList.remove('preview-changed'); void node.offsetWidth;
      node.classList.add('preview-changed');
    }
    node.dataset.lastText = node.textContent;
  });

  // Live timer — start ticking immediately
  renderPreviewElapsed();

  if (connected) {
    els.previewStatusBadge.classList.remove('offline');
    els.previewStatusBadge.classList.add('online');
    els.previewStatusBadge.textContent = t('online');
  } else {
    els.previewStatusBadge.classList.remove('online');
    els.previewStatusBadge.classList.add('offline');
    els.previewStatusBadge.textContent = t('offline');
  }
}

// Tick the elapsed timer every second (Discord-style live counter)
setInterval(renderPreviewElapsed, 1000);

let tempRestoreTimer = null;
let tempRestoreActivity = null;

async function applyPresence() {
  const activity = readForm();
  const validation = validateForm(activity);
  if (!validation.valid) {
    showToast(validation.message, 'error');
    return;
  }

  // Temporary presence: schedule auto-restore of whatever is live right now
  const minsSelect = document.getElementById('temp-presence-mins');
  const mins = minsSelect ? parseInt(minsSelect.value, 10) || 0 : 0;
  if (tempRestoreTimer) { clearTimeout(tempRestoreTimer); tempRestoreTimer = null; }
  if (mins > 0) {
    tempRestoreActivity = currentActivity && currentActivity.details
      ? { ...currentActivity }
      : { details: 'Back from a quick break', state: '', type: 0 };
    tempRestoreTimer = setTimeout(() => {
      if (tempRestoreActivity && rpcConnected) {
        wickedRP.setPresence(tempRestoreActivity);
        updatePreview(tempRestoreActivity, rpcConnected);
        showToast('Temporary presence ended — previous presence restored.', 'info');
      }
      tempRestoreTimer = null;
    }, mins * 60 * 1000);
    showToast(`Applied — auto-restores in ${mins} minutes.`, 'success');
  } else {
    showToast(t('presenceApplied'), 'success');
  }

  const res = await wickedRP.setPresence(activity);
  if (res && res.success===false) { showToast(res.error||'Discord rejected presence — check account is connected','error'); return; }
  if (!rpcConnected) showToast('Saved — will show when Discord connects. Open Discord first.','info');
  updatePreview(activity, rpcConnected);
  advanceGettingStarted();
}

function clearPresence() {
  wickedRP.clearPresence();
  els.previewName.textContent = '—';
  els.previewState.textContent = '—';
  els.previewMeta.textContent = '';
  els.previewImage.classList.remove('has-image');
  els.previewImage.style.backgroundImage = '';
  els.previewImage.innerHTML = '<div class="image-placeholder">No Image</div>';
  els.previewButtons.innerHTML = '';
  els.previewStatusBadge.classList.remove('online');
  els.previewStatusBadge.classList.add('offline');
  els.previewStatusBadge.textContent = t('offline');
  showToast(t('presenceCleared'), 'info');
}

els.btnApply.addEventListener('click', applyPresence);
els.btnApplyForm.addEventListener('click', applyPresence);

// Preview Only — update the mockup, never send to Discord
const btnApplyPreview = document.getElementById('btn-apply-preview');
if (btnApplyPreview) {
  btnApplyPreview.addEventListener('click', () => {
    const activity = readForm();
    updatePreview(activity, rpcConnected);
    showToast('Preview updated — nothing sent to Discord.', 'info');
  });
}
els.btnClear.addEventListener('click', clearPresence);
els.btnClearForm.addEventListener('click', clearPresence);

// Activity type selector
els.activityTypeSelect.addEventListener('change', () => {
  const typeId = els.activityTypeSelect.value;
  const type = ACTIVITY_TYPES.find((t) => t.id === typeId);
  if (type) {
    els.fieldDetails.value = type.details;
    els.fieldState.value = type.state;
    // Show streaming URL field only for Streaming type
    const streamRow = document.getElementById('stream-url-row');
    if (streamRow) streamRow.style.display = type.type === 1 ? '' : 'none';
    if (type.url && !els.fieldStreamUrl.value) {
      els.fieldStreamUrl.value = type.url;
    }
    updatePreview(readForm(), rpcConnected);
  }
});

// Quick timer tools (Vencord-style)
const btnTimerNow = document.getElementById('btn-timer-now');
if (btnTimerNow) {
  btnTimerNow.addEventListener('click', () => {
    els.fieldStart.value = Math.floor(Date.now() / 1000);
    updatePreview(readForm(), rpcConnected);
    showToast('Timer started — elapsed counter is live.', 'success');
  });
}
const btnTimerClear = document.getElementById('btn-timer-clear');
if (btnTimerClear) {
  btnTimerClear.addEventListener('click', () => {
    els.fieldStart.value = '';
    els.fieldEnd.value = '';
    updatePreview(readForm(), rpcConnected);
    showToast('Timer cleared.', 'info');
  });
}

// Real-time preview
const formInputs = [
  els.fieldDetails, els.fieldState, els.fieldAppId, els.fieldStart, els.fieldEnd,
  els.fieldLargeImage, els.fieldLargeText, els.fieldSmallImage, els.fieldSmallText,
  els.fieldBtn1Label, els.fieldBtn1Url, els.fieldBtn2Label, els.fieldBtn2Url,
  els.fieldPartySize, els.fieldPartyMax,
];
formInputs.forEach((input) => {
  input.addEventListener('input', () => {
    updatePreview(readForm(), rpcConnected);
  });
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'Enter') {
    e.preventDefault();
    applyPresence();
  }
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal:not(.hidden)').forEach(closeModal);
  }
  if (e.key === 'F1') {
    e.preventDefault();
    openModal(els.helpModal);
  }
  if (e.ctrlKey && e.key.toLowerCase() === 'o') {
    e.preventDefault();
    showView('media');
    loadMedia();
  }
  if (e.ctrlKey && e.key.toLowerCase() === 's') {
    e.preventDefault();
    els.btnSaveProfile.click();
  }
});

// Preset grid — one click fills the form AND applies to Discord
function renderPresetGrid() {
  const grid = document.getElementById('preset-grid');
  if (!grid) return;
  grid.innerHTML = '';
  presets.forEach((preset) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'preset-card';
    card.title = `${preset.details || preset.name} — ${preset.state || ''}`;
    card.innerHTML = `
      <span class="preset-emoji">${preset.emoji || '✨'}</span>
      <span class="preset-name">${escapeHtml(preset.name)}</span>
    `;
    card.addEventListener('click', () => applyPresetOneClick(preset));
    grid.appendChild(card);
  });
}

function applyPresetOneClick(preset) {
  // Normalize: fill form with preset + correct activity type
  const typeDef = ACTIVITY_TYPES.find((t) => t.type === preset.type) || ACTIVITY_TYPES[0];
  if (els.activityTypeSelect) els.activityTypeSelect.value = typeDef.id;
  const full = { ...preset, type: preset.type !== undefined ? preset.type : 0, appId: null };
  writeForm(full);
  const activity = readForm();
  updatePreview(activity, rpcConnected);
  if (rpcConnected) {
    wickedRP.setPresence(activity);
    showToast(`"${preset.name}" applied to Discord.`, 'success');
  } else {
    showToast(`"${preset.name}" loaded — connect to Discord to apply.`, 'info');
  }
  advanceGettingStarted();
}

// ---------------------------------------------------------------- RPC status
wickedRP.onRpcStatus((data) => {
  rpcConnected = !!data.connected;
  connectedInstances = data.instances || [];
  if (data.sync) applyAccountSync(data.sync);
  els.statusDot.classList.toggle('connected', rpcConnected);
  els.statusDot.classList.toggle('disconnected', !rpcConnected);
  els.statusText.textContent = rpcConnected ? t('connected') : t('disconnected');
  els.btnConnect.style.display = rpcConnected ? 'none' : 'inline-flex';
  els.btnDisconnect.style.display = rpcConnected ? 'flex' : 'none';
  if (btnReconnect) btnReconnect.style.display = rpcConnected ? 'none' : 'inline-flex';
  // Show the connected Discord account
  const userEl = document.getElementById('connected-user');
  if (userEl) {
    const primary = connectedInstances.find(i => i.id === selectedDiscordType && i.connected && i.user);
    if (primary) {
      userEl.textContent = `${primary.user.displayName} (@${primary.user.username})`;
      userEl.style.display = 'block';
      try { localStorage.setItem('wickedRP.account', `@${primary.user.username}`); } catch (e) {}
    } else if (!rpcConnected) {
      userEl.style.display = 'none';
    }
  }
  updatePreview(readForm(), rpcConnected);
  renderDiscordInstances();

  if (rpcConnected && autoApplyPending) {
    autoApplyPending = false;
    const activity = readForm();
    if (activity.details) {
      wickedRP.setPresence(activity);
      showToast(t('presenceRestored'), 'info');
    }
  }
});

wickedRP.onRpcError((data) => {
  els.statusText.textContent = t('failedToConnect') + ' ' + (data.message || 'Unknown');
  els.statusDot.classList.add('disconnected');
  els.statusDot.classList.remove('connected');
  rpcConnected = false;
  showToast(t('failedToConnect') + ' ' + (data.message || 'Unknown'), 'error');
});

wickedRP.onPresenceUpdated((data) => {
  updatePreview(data.activity, true);
  showToast(t('presenceUpdated'), 'success');
});

wickedRP.onPresenceCleared(() => {
  clearPresence();
});

// ---------------------------------------------------------------- connect / disconnect
els.btnConnect.addEventListener('click', async () => {
  const appId = els.discordAppId.value.trim();
  if (!/^\d{17,20}$/.test(appId)) {
    showToast(t('invalidAppId'), 'error');
    return;
  }
  try {
    await wickedRP.connectDiscord({ discordType: selectedDiscordType, appId });
    selectDiscordType(selectedDiscordType);
  } catch (err) {
    showToast(t('failedToConnect') + ' ' + err.message, 'error');
  }
});

els.btnDisconnect.addEventListener('click', async () => {
  try {
    await wickedRP.disconnectDiscord(selectedDiscordType);
  } catch (err) {
    showToast(t('failedToDisconnect') + ' ' + err.message, 'error');
  }
});

// Copy Application ID
if (els.btnCopyAppId) {
  els.btnCopyAppId.addEventListener('click', async () => {
    const appId = els.discordAppId.value.trim();
    if (!appId) return;
    try {
      await navigator.clipboard.writeText(appId);
      showToast(t('copySuccess'), 'success');
    } catch (err) {
      showToast('Failed to copy Application ID.', 'error');
    }
  });
}

// Discord type selector
const discordTypeSelect = document.getElementById('discord-type-select');
if (discordTypeSelect) {
  discordTypeSelect.value = selectedDiscordType;
  discordTypeSelect.addEventListener('change', (e) => {
    selectDiscordType(e.target.value);
  });
}

// Reconnect button
const btnReconnect = document.getElementById('btn-reconnect');
if (btnReconnect) {
  btnReconnect.addEventListener('click', async () => {
    const appId = els.discordAppId.value.trim();
    if (!/^\d{17,20}$/.test(appId)) {
      showToast(t('invalidAppId'), 'error');
      return;
    }
    try {
      await wickedRP.connectDiscord({ discordType: selectedDiscordType, appId });
      selectDiscordType(selectedDiscordType);
      showToast('Reconnecting to Discord...', 'info');
    } catch (err) {
      showToast(t('failedToConnect') + ' ' + err.message, 'error');
    }
  });
}

// Test Connection button
const btnTestConnection = document.getElementById('btn-test-connection');
if (btnTestConnection) {
  btnTestConnection.addEventListener('click', async () => {
    const appId = els.discordAppId.value.trim();
    if (!/^\d{17,20}$/.test(appId)) {
      showToast(t('invalidAppId'), 'error');
      return;
    }
    btnTestConnection.textContent = t('testing');
    btnTestConnection.disabled = true;
    try {
      const result = await wickedRP.testConnection({
        discordType: selectedDiscordType,
        appId,
      });
      if (result.success) {
        showToast(result.message || t('connectionTested'), 'success');
      } else {
        showToast(result.error || t('failedToConnect'), 'error');
      }
    } catch (err) {
      showToast(t('failedToConnect') + ' ' + err.message, 'error');
    } finally {
      btnTestConnection.textContent = t('testConnection');
      btnTestConnection.disabled = false;
    }
  });
}

// Dev portal button
if (els.btnDevPortal) {
  els.btnDevPortal.addEventListener('click', () => {
    wickedRP.openUrl('https://discord.com/developers/applications');
  });
}

// Open the asset upload page directly for the current App ID (GIF/image workflow)
const btnOpenAssetsPage = document.getElementById('btn-open-assets-page');
if (btnOpenAssetsPage) {
  btnOpenAssetsPage.addEventListener('click', () => {
    const appId = els.discordAppId.value.trim() || DEFAULT_APP_ID;
    if (!/^\d{17,20}$/.test(appId)) {
      showToast(t('invalidAppId'), 'error');
      return;
    }
    wickedRP.openUrl(`https://discord.com/developers/applications/${appId}/rich-presence/assets`);
  });
}

// Copy Image Key button
const btnCopyImageKey = document.getElementById('btn-copy-image-key');
if (btnCopyImageKey) {
  btnCopyImageKey.addEventListener('click', async () => {
    if (!selectedMedia) {
      showToast('Please select an image first.', 'error');
      return;
    }
    try {
      const result = await wickedRP.copyImageKey(selectedMedia);
      if (result.success) {
        await navigator.clipboard.writeText(result.key);
        showToast(`Image key "${result.key}" copied!`, 'success');
        els.fieldLargeImage.value = result.key;
        updatePreview(readForm(), rpcConnected);
      } else {
        showToast('Failed to copy image key.', 'error');
      }
    } catch (err) {
      showToast('Failed to copy image key.', 'error');
    }
  });
}

// Media search
const mediaSearch = document.getElementById('media-search');
if (mediaSearch) {
  mediaSearch.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const items = document.querySelectorAll('.media-item');
    items.forEach((item) => {
      const name = item.querySelector('.media-name').textContent.toLowerCase();
      item.style.display = name.includes(term) ? '' : 'none';
    });
  });
}

// Profile search
const profileSearch = document.getElementById('profile-search');
if (profileSearch) {
  profileSearch.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    const items = document.querySelectorAll('.profile-item');
    items.forEach((item) => {
      const name = item.querySelector('.profile-name').textContent.toLowerCase();
      item.style.display = name.includes(term) ? '' : 'none';
    });
  });
}

// Clear All fields
const btnClearAll = document.getElementById('btn-clear-all');
if (btnClearAll) {
  btnClearAll.addEventListener('click', () => {
    if (!confirm('Clear all presence fields?')) return;
    els.fieldDetails.value = '';
    els.fieldState.value = '';
    els.fieldAppId.value = '';
    els.fieldStart.value = '';
    els.fieldEnd.value = '';
    els.fieldLargeImage.value = '';
    els.fieldLargeText.value = '';
    els.fieldSmallImage.value = '';
    els.fieldSmallText.value = '';
    els.fieldBtn1Label.value = '';
    els.fieldBtn1Url.value = '';
    els.fieldBtn2Label.value = '';
    els.fieldBtn2Url.value = '';
    els.fieldPartySize.value = '';
    els.fieldPartyMax.value = '';
    els.fieldMatchSecret.value = '';
    els.fieldJoinSecret.value = '';
    els.fieldSpectateSecret.value = '';
    updatePreview(readForm(), rpcConnected);
    showToast('All fields cleared.', 'info');
  });
}

// ---------------------------------------------------------------- profiles
async function loadProfiles() {
  const settings = await wickedRP.getStoredSettings();
  profiles = settings.profiles || [];
  activeProfileId = settings.activeProfile || null;
  els.discordAppId.value = settings.discordAppId || DEFAULT_APP_ID;
  els.settingAppId.value = settings.discordAppId || DEFAULT_APP_ID;
  currentTheme = settings.theme || 'dark';
  currentLang = settings.language || 'en';
  selectedDiscordType = settings.selectedDiscordType || 'discord';
  selectedDiscordTypes = settings.selectedDiscordTypes || [selectedDiscordType];
  if (els.settingLang) els.settingLang.value = currentLang;
  applyTheme(currentTheme);
  applyTranslations();
  renderProfiles();
  await loadDiscordInstances();
  if (activeProfileId) {
    const profile = profiles.find((p) => p.id === activeProfileId);
    if (profile) {
      writeForm(profile.activity);
      updatePreview(profile.activity, rpcConnected);
    }
  }
}

// ---------------------------------------------------------------- Discord instances
async function loadDiscordInstances() {
  try {
    discordInstances = await wickedRP.getDiscordInstances();
    connectedInstances = await wickedRP.getConnectedInstances();
    if (wickedRP.getAccountSync) applyAccountSync(await wickedRP.getAccountSync());
    renderDiscordInstances();
  } catch (e) {
    console.error('Failed to load Discord instances:', e.message);
  }
}
function applyAccountSync(sync) {
  if (!sync) return;
  accountSync = sync;
  if (Array.isArray(sync.selectedIds) && sync.selectedIds.length) selectedDiscordTypes = sync.selectedIds;
  if (sync.primaryId) selectedDiscordType = sync.primaryId;
  const sel = document.getElementById('discord-type-select');
  if (sel) sel.value = selectedDiscordType;
  const all = document.getElementById('apply-all-accounts');
  if (all) all.checked = !!sync.applyAll;
  const sum = document.getElementById('account-sync-summary');
  if (sum) sum.textContent = `${sync.distinctAccounts} distinct account(s) synced · ${sync.selectedIds.length} selected · ${sync.targets.length} receiving presence` +
    (sync.duplicates && sync.duplicates.length ? ' · ⚠️ same account on multiple clients' : '') +
    ` · synced ${new Date(sync.syncedAt).toLocaleTimeString()}`;
}
async function saveAccountSelection(ids, primaryId, applyAll) {
  const r = await wickedRP.setSelectedAccounts({ ids, primaryId, applyAll });
  if (r && r.sync) applyAccountSync(r.sync);
  renderDiscordInstances();
  return r;
}
function renderDiscordInstances() {
  let statusEl = document.getElementById('discord-auto-status');
  if (!statusEl) return;
  const rows = accountSync && accountSync.accounts ? accountSync.accounts.filter(a => a.running || a.connected)
    : discordInstances.map(d => ({ ...d, connected: !!connectedInstances.find(i => i.id === d.id)?.connected,
        user: connectedInstances.find(i => i.id === d.id)?.user || null,
        label: connectedInstances.find(i => i.id === d.id)?.label || d.name,
        selected: selectedDiscordTypes.includes(d.id), primary: d.id === selectedDiscordType, syncState: 'waiting' }));
  if (!rows.length) {
    statusEl.innerHTML = '<span style="color:var(--text-dim);font-size:11px;">No Discord detected — open Discord, PTB, Canary, or Development</span>';
    statusEl.style.display = 'block';
    return;
  }
  statusEl.innerHTML = rows.map((a) => {
    const name = a.user ? `${escapeHtml(a.user.displayName || a.user.username)} <span style="opacity:.75">@${escapeHtml(a.user.username)}</span>` : 'waiting for account…';
    const badge = a.primary ? ' ★ primary' : '';
    const dup = a.duplicate ? ' ⚠️ duplicate account' : '';
    const state = a.connected ? `🟢 synced${a.pipe != null ? ' · pipe ' + a.pipe : ''}` : '🟡 running, connecting…';
    const avatar = a.avatarUrl ? `<img src="${escapeHtml(a.avatarUrl)}" alt="" style="width:28px;height:28px;border-radius:50%;vertical-align:middle;margin-right:6px">` : '';
    const profileOpts = ['<option value="">Profile: current</option>'].concat((profiles || []).map(pr =>
      `<option value="${escapeHtml(pr.id)}">${escapeHtml(pr.name)}</option>`)).join('');
    return `<div class="discord-account-card" data-type="${a.id}" style="margin:4px 0;padding:8px;border-radius:10px;border:1px solid var(--border);cursor:pointer;${a.primary ? 'outline:2px solid var(--success);' : ''}${a.selected ? '' : 'opacity:.72;'}">
      <label style="display:flex;gap:6px;align-items:center;cursor:pointer" title="Use this account">
        <input type="checkbox" class="discord-account-check" data-type="${a.id}" ${a.selected ? 'checked' : ''}>
        ${avatar}<span><b>${escapeHtml(a.name)}</b>${badge}<br>${name}<br><small>${state}${dup}</small></span>
      </label>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">
        <button class="btn-outline acct-only" data-type="${a.id}">Only this</button>
        <button class="btn-outline acct-apply" data-type="${a.id}" ${a.connected ? '' : 'disabled'}>Apply here</button>
        <button class="btn-outline acct-clear" data-type="${a.id}" ${a.connected ? '' : 'disabled'}>Clear here</button>
        <select class="acct-profile" data-type="${a.id}" title="Presence profile for this account">${profileOpts}</select>
      </div></div>`;
  }).join('');
  statusEl.style.display = 'block';
  statusEl.querySelectorAll('.discord-account-check').forEach(cb => cb.addEventListener('change', async (e) => {
    e.stopPropagation();
    let ids = cb.checked ? [...new Set([...selectedDiscordTypes, cb.dataset.type])]
      : selectedDiscordTypes.filter(id => id !== cb.dataset.type);
    if (!ids.length) { cb.checked = true; showToast('Keep at least one account selected.', 'info'); return; }
    await saveAccountSelection(ids, ids.includes(selectedDiscordType) ? selectedDiscordType : ids[0]);
    showToast(`Presence targets: ${ids.length} account(s)`, 'success');
  }));
  statusEl.querySelectorAll('.discord-account-card').forEach(card => card.addEventListener('click', async (e) => {
    if (e.target.closest('button,select,input,label')) return;
    const result = await wickedRP.switchDiscordAccount(card.dataset.type);
    if (result?.ok) { selectedDiscordType = result.selectedId; if (result.sync) applyAccountSync(result.sync); showToast(result.message, 'success'); }
    else showToast(result?.error || 'Could not switch account', 'error');
    loadDiscordInstances();
  }));
  statusEl.querySelectorAll('.acct-only').forEach(b => b.addEventListener('click', async () => {
    await saveAccountSelection([b.dataset.type], b.dataset.type);
    const result = await wickedRP.switchDiscordAccount(b.dataset.type);
    showToast(result?.message || 'Selected only this account', result?.ok ? 'success' : 'error');
    loadDiscordInstances();
  }));
  statusEl.querySelectorAll('.acct-apply').forEach(b => b.addEventListener('click', async () => {
    const r = await wickedRP.applyAccountPresence({ discordType: b.dataset.type, activity: readForm() });
    showToast(r.success ? 'Presence applied to that account.' : (r.error || 'Apply failed'), r.success ? 'success' : 'error');
  }));
  statusEl.querySelectorAll('.acct-clear').forEach(b => b.addEventListener('click', async () => {
    const r = await wickedRP.clearAccountPresence(b.dataset.type);
    showToast(r.success ? 'Presence cleared on that account.' : (r.error || 'Clear failed'), r.success ? 'success' : 'error');
  }));
  statusEl.querySelectorAll('.acct-profile').forEach(sel => sel.addEventListener('change', async () => {
    const r = await wickedRP.assignAccountProfile({ discordType: sel.dataset.type, profileId: sel.value || null });
    showToast(r.success ? `Profile assigned to ${r.account}` : (r.error || 'Assign failed'), r.success ? 'success' : 'error');
  }));
}

function selectDiscordType(type) {
  selectedDiscordType = type;
  wickedRP.saveSelectedDiscordType(type);
  renderDiscordInstances();
  showToast(`Selected ${type.charAt(0).toUpperCase() + type.slice(1)} as default Discord`, 'info');
}

// ---------------------------------------------------------------- renderProfiles (existing)

function renderProfiles() {
  els.profilesList.innerHTML = '';
  if (profiles.length === 0) {
    els.emptyProfiles.classList.remove('hidden');
    return;
  }
  els.emptyProfiles.classList.add('hidden');

  // Favorites sort first
  const sorted = [...profiles].sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));

  sorted.forEach((profile) => {
    const item = document.createElement('div');
    item.className = `profile-item ${profile.id === activeProfileId ? 'active' : ''}`;
    item.innerHTML = `
      <div class="profile-info">
        <div class="profile-name">${profile.favorite ? '<span class="fav-star">★</span> ' : ''}${escapeHtml(profile.name)}</div>
        <div class="profile-activity">${escapeHtml(profile.activity?.details || profile.activity?.state || '')}</div>
      </div>
      <div class="profile-actions">
        <button class="btn-ghost-sm profile-btn-fav" data-id="${profile.id}" title="${profile.favorite ? 'Unfavorite' : 'Favorite (pins to top)'}">
          ${profile.favorite ? '★' : '☆'}
        </button>
        <button class="btn-ghost-sm profile-btn-share" data-id="${profile.id}" title="Copy share code">
          <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
        </button>
        <button class="btn-ghost-sm profile-btn-load" data-id="${profile.id}" title="${t('load')}">
          <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.34 9.45a.5.5 0 0 1-.832.83l-9.45-3.34a.5.5 0 0 1-.832-.83l3.34-9.45a.5.5 0 0 1 1.664 0l3.34 9.45a.5.5 0 0 1 .832.83z"/></svg>
          ${t('load')}
        </button>
        <button class="btn-danger-sm profile-btn-delete" data-id="${profile.id}" title="${t('delete')}">
          <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          ${t('delete')}
        </button>
      </div>
    `;
    els.profilesList.appendChild(item);
  });

  els.profilesList.querySelectorAll('.profile-btn-fav').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const profile = profiles.find((p) => p.id === id);
      if (profile) {
        profile.favorite = !profile.favorite;
        await saveSettings({ profiles });
        renderProfiles();
      }
    });
  });

  els.profilesList.querySelectorAll('.profile-btn-delete').forEach((btn)=>btn.addEventListener('click',(e)=>{e.stopPropagation();const pr=profiles.find(p=>p.id===btn.dataset.id);deleteProfile(pr?pr.name:'',btn.dataset.id);}));
  els.profilesList.querySelectorAll('.profile-btn-load').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      activeProfileId = id;
      const profile = profiles.find((p) => p.id === id);
      if (profile) {
        writeForm(profile.activity);
        updatePreview(profile.activity, rpcConnected);
        saveSettings({ activeProfile: id });
        renderProfiles();
        showToast(t('profileLoaded'), 'info');
      }
    });
  });
}

async function deleteProfile(name, id) {
  if (!confirm(t('deleteConfirm'))) return;
  profiles = profiles.filter((p) => p.id !== id);
  if (activeProfileId === id) activeProfileId = null;
  await saveSettings({ profiles, activeProfile: activeProfileId });
  renderProfiles();
}

window.deleteProfile = deleteProfile;

els.btnNewProfile.addEventListener('click', () => {
  showView('presence');
  els.profileName.focus();
});

els.btnSaveProfile.addEventListener('click', async () => {
  const name = els.profileName.value.trim();
  if (!name) {
    showToast(t('enterProfileName'), 'error');
    return;
  }
  const activity = readForm();
  if (!activity.details) {
    showToast(t('pleaseConfigureActivity'), 'error');
    return;
  }

  const id = 'profile-' + Date.now();
  profiles.push({ id, name, activity, createdAt: Date.now() });
  activeProfileId = id;
  els.profileName.value = '';
  await saveSettings({ profiles, activeProfile: id });
  renderProfiles();
  showToast(t('profileSaved'), 'success');
  showView('presence');
});

// ---------------------------------------------------------------- media manager
async function loadMedia() {
  try {
    const settings = await wickedRP.getStoredSettings();
    mediaList = settings.mediaList || [];
    renderMedia();
  } catch (e) {
    showToast(t('failedToInitialize') + ': ' + e.message, 'error');
  }
}

function renderMedia() {
  els.mediaList.innerHTML = '';
  const filter = els.mediaTypeFilter.value;

  const filtered = mediaList.filter((m) => {
    if (filter === 'images') return m.isImage;
    if (filter === 'videos') return m.isVideo;
    return true;
  });

  if (filtered.length === 0) {
    els.mediaEmpty.classList.remove('hidden');
    return;
  }
  els.mediaEmpty.classList.add('hidden');

  filtered.forEach((media) => {
    const item = document.createElement('div');
    item.className = `media-item ${selectedMedia === media.name ? 'selected' : ''}`;
    item.onclick = () => {
      selectedMedia = media.name;
      renderMedia();
      els.useMediaBtn.disabled = false;
    };

    let preview = '';
    let gifBadge = '';
    if (media.isImage) {
      const isGif = media.name.toLowerCase().endsWith('.gif');
      gifBadge = isGif
        ? '<div class="gif-badge">GIF</div>'
        : '';
      preview = `<img src="${media.url}" class="media-thumb" alt="${escapeHtml(media.name)}">${gifBadge}`;
    } else if (media.isVideo) {
      preview = `<video class="media-thumb" muted playsinline><source src="${media.url}" type="${media.isVideo ? 'video/mp4' : ''}">Your browser does not support video</video>`;
    } else {
      preview = `<div class="media-thumb media-file-icon">📄</div>`;
    }

    item.innerHTML = `
      ${preview}
      <div class="media-info">
        <div class="media-name">${escapeHtml(media.name)}</div>
        <div class="media-size">${(media.size / 1024).toFixed(1)} KB</div>
      </div>
      <div class="media-actions">
        <button class="btn-icon media-copy-key" title="Copy Image Key" data-name="${escapeHtml(media.name)}">
          <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
        <button class="media-delete" title="Delete" data-name="${escapeHtml(media.name)}">×</button>
      </div>
    `;
    els.mediaList.appendChild(item);
  });

  els.mediaList.querySelectorAll('.media-copy-key').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();window.copyImageKeyFromMedia(b.dataset.name);}));
  els.mediaList.querySelectorAll('.media-delete').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();deleteMedia(b.dataset.name);}));
  els.useMediaBtn.disabled = !selectedMedia;
}

async function deleteMedia(filename) {
  if (!confirm(`Delete "${filename}"?`)) return;
  const result = await wickedRP.deleteMedia(filename);
  if (result.success) {
    showToast(t('mediaDeleted'), 'info');
    selectedMedia = null;
    loadMedia();
  } else {
    showToast(t('failedToInitialize') + ': ' + result.error, 'error');
  }
}

window.deleteMedia = deleteMedia;

window.copyImageKeyFromMedia = async (filename) => {
  try {
    const result = await wickedRP.copyImageKey(filename);
    if (result.success) {
      await navigator.clipboard.writeText(result.key);
      showToast(`Image key "${result.key}" copied!`, 'success');
      els.fieldLargeImage.value = result.key;
      updatePreview(readForm(), rpcConnected);
    } else {
      showToast('Failed to copy image key.', 'error');
    }
  } catch (err) {
    showToast('Failed to copy image key.', 'error');
  }
};

els.mediaUpload.addEventListener('change', async (e) => {
  const files=[...e.target.files]; if(!files.length)return;
  try{const payload=[]; for(const f of files){payload.push({name:f.name,data:new Uint8Array(await f.arrayBuffer())});}
  const r=await wickedRP.uploadMedia(payload); mediaList=r.mediaList||mediaList; renderMedia();
  showToast(r.saved?.length?`${r.saved.length} file(s) uploaded.`:'Upload failed — supported images/videos up to 25 MB.',r.saved?.length?'success':'error');
  }catch(err){showToast('Upload failed: '+err.message,'error');} e.target.value='';
});

els.useMediaBtn.addEventListener('click', () => {
  if (!selectedMedia) return;
  els.fieldLargeImage.value = selectedMedia.replace(/\.[^/.]+$/,'');
  updatePreview(readForm(), rpcConnected);
  showView('presence');
  showToast(`Selected image: ${selectedMedia}`, 'success');
});

els.mediaTypeFilter.addEventListener('change', renderMedia);

// ---------------------------------------------------------------- import/export profiles
els.btnExportProfiles.addEventListener('click', async () => {
  const result = await wickedRP.exportProfiles();
  if (!result.success) {
    showToast(t('importInvalid'), 'error');
    return;
  }
  const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wicked-rp-profiles-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(t('exportSuccess'), 'success');
});

els.importFile.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      const data = JSON.parse(evt.target.result);
      const result = await wickedRP.importProfiles(data);
      if (result.success) {
        showToast(t('importSuccess'), 'success');
        await loadProfiles();
      } else {
        showToast(t('importInvalid'), 'error');
      }
    } catch (err) {
      showToast(t('importInvalid'), 'error');
    }
    e.target.value = '';
  };
  reader.readAsText(file);
});

els.btnImportProfiles.addEventListener('click', () => {
  els.importFile.click();
});

// ---------------------------------------------------------------- settings
async function loadSettings() {
  const settings = await wickedRP.getStoredSettings();
  els.settingStartOnBoot.checked = !!settings.startOnBoot;
  els.settingMinimizeToTray.checked = settings.minimizeToTray !== false;
  els.settingAutoApply.checked = settings.autoApply !== false;
  const uc=document.getElementById('setting-update-check'); if(uc) uc.checked = settings.updateCheckOnOpen !== false;
  const sm=document.getElementById('setting-start-minimised'); if(sm) sm.checked = !!settings.startMinimised;
  els.settingAppId.value = settings.discordAppId || DEFAULT_APP_ID;
  currentTheme = settings.theme || 'dark';
  currentLang = settings.language || 'en';
  if (els.settingLang) els.settingLang.value = currentLang;
  applyTheme(currentTheme);
  applyTranslations();
}

els.btnSaveSettings.addEventListener('click', async () => {
  if(!/^\d{17,20}$/.test(els.settingAppId.value.trim())){showToast(t('invalidAppId'),'error');return;}
  await saveSettings({
    startOnBoot: els.settingStartOnBoot.checked,
    minimizeToTray: els.settingMinimizeToTray.checked,
    autoApply: els.settingAutoApply.checked,
    updateCheckOnOpen: document.getElementById('setting-update-check')?.checked !== false,
    startMinimised: !!document.getElementById('setting-start-minimised')?.checked,
    discordAppId: els.settingAppId.value.trim(),
    language: els.settingLang ? els.settingLang.value : 'en',
  });
  showToast(t('settingsSaved'), 'success');
});

// ---------------------------------------------------------------- presets
async function loadPresetsData() {
  presets = await wickedRP.getPresets();
  renderPresetGrid();
}

// ---------------------------------------------------------------- automations
let gameRules = [];
let scheduleRules = [];

function renderScheduleRules() {
  const list = els.scheduleRulesList;
  if (!list) return;
  list.innerHTML = '';
  if (scheduleRules.length === 0) {
    list.innerHTML = '<p class="field-hint" style="padding:10px 0;">No schedule rules yet. Example: 09:00 → 17:00 shows "Working" every day.</p>';
    return;
  }
  scheduleRules.forEach((rule) => {
    const item = document.createElement('div');
    item.className = 'game-rule-item';
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const daysText = Array.isArray(rule.days) && rule.days.length > 0
      ? rule.days.map((d) => dayNames[d]).join(', ')
      : 'Every day';
    item.innerHTML = `
      <div class="game-rule-info">
        <div class="game-rule-process">🕐 ${escapeHtml(rule.start)} → ${escapeHtml(rule.end)} <span class="field-hint">(${daysText})</span></div>
        <div class="game-rule-activity">${escapeHtml(rule.details || '')}${rule.state ? ' — ' + escapeHtml(rule.state) : ''}</div>
      </div>
      <button class="btn-danger-sm" title="Remove rule">Remove</button>
    `;
    item.querySelector('button').addEventListener('click', () => {
      scheduleRules = scheduleRules.filter((r) => r.id !== rule.id);
      renderScheduleRules();
    });
    list.appendChild(item);
  });
}

async function loadAutomations() {
  try {
    const auto = await wickedRP.getAutomations();
    els.autoGameToggle.checked = !!auto.gameDetect;
    els.autoIdleToggle.checked = !!auto.idleDetect;
    els.autoMediaToggle.checked = !!auto.mediaDetect;
    els.autoIdleMin.value = auto.idleThresholdMin || 10;
    els.autoIdleDetails.value = (auto.idleActivity && auto.idleActivity.details) || 'Away';
    els.autoIdleState.value = (auto.idleActivity && auto.idleActivity.state) || 'Idle — AFK';
    els.autoMediaTemplate.value = auto.mediaTemplate || '🎵 {title}';
    if (els.autoMediaShareToggle) els.autoMediaShareToggle.checked = !!auto.mediaShareButton;
    if (els.autoMediaAppMode) els.autoMediaAppMode.value = auto.mediaAppMode || 'all';
    if (els.autoMediaAppList) els.autoMediaAppList.value = auto.mediaAppList || '';
    if (els.autoMediaPausedToggle) els.autoMediaPausedToggle.checked = !!auto.mediaShowPaused;
    if (els.autoMediaLyricsToggle) els.autoMediaLyricsToggle.checked = !!auto.mediaLyrics;
    if (els.autoMediaStickyToggle) els.autoMediaStickyToggle.checked = !!auto.mediaStickyPaused;
    if (els.autoMediaStickyMin) els.autoMediaStickyMin.value = auto.mediaStickyMinutes || 0;
    if (els.autoMediaPodcastMode) els.autoMediaPodcastMode.value = auto.mediaPodcastMode || 'show';
    if (els.autoMediaExclude) els.autoMediaExclude.value = auto.mediaExcludeSongs || '';
    if (els.autoMediaOverrides) els.autoMediaOverrides.value = auto.mediaPlayerOverrides || '';
    if (els.autoMediaCoverToggle) els.autoMediaCoverToggle.checked = !!auto.mediaCoverArt;
    if (els.autoMediaArtworkToggle) els.autoMediaArtworkToggle.checked = !!auto.mediaAnimatedArtwork;
    if (els.autoMediaArtwork) els.autoMediaArtwork.value = auto.mediaArtworkOverrides || '';
    if (els.autoSchedulerToggle) els.autoSchedulerToggle.checked = !!auto.schedulerEnabled;
    if (els.autoSchedulerMin) els.autoSchedulerMin.value = auto.schedulerIntervalMin || 30;
    if (els.autoWeatherToggle) els.autoWeatherToggle.checked = !!auto.weatherEnabled;
    if (els.autoWeatherLat) els.autoWeatherLat.value = auto.weatherLat || '';
    if (els.autoWeatherLon) els.autoWeatherLon.value = auto.weatherLon || '';
    if (els.autoWeatherTemplate) els.autoWeatherTemplate.value = auto.weatherTemplate || '🌍 {temp}°C — {desc}';
    if (els.autoStatsToggle) els.autoStatsToggle.checked = !!auto.statsEnabled;
    if (els.autoStatsTemplate) els.autoStatsTemplate.value = auto.statsTemplate || '💻 CPU {cpu}% | RAM {ram}%';
    if (els.autoSchedTimeToggle) els.autoSchedTimeToggle.checked = !!auto.scheduleEnabled;
    if (els.autoRotationToggle) els.autoRotationToggle.checked = !!auto.rotationEnabled;
    if (els.autoRotationMin) els.autoRotationMin.value = auto.rotationIntervalMin || 15;
    if (els.autoRotationMessages) els.autoRotationMessages.value = auto.rotationMessages || '';
    if (els.autoBatteryToggle) els.autoBatteryToggle.checked = !!auto.batteryEnabled;
    if (els.autoBatteryTemplate) els.autoBatteryTemplate.value = auto.batteryTemplate || '🔋 {battery}%';
    if (els.autoBreakToggle) els.autoBreakToggle.checked = !!auto.breakReminderEnabled;
    if (els.autoBreakHours) els.autoBreakHours.value = auto.breakReminderHours || 2;
    if (els.autoActiveAppToggle) els.autoActiveAppToggle.checked = !!auto.activeAppEnabled;
    if (els.autoActiveAppTemplate) els.autoActiveAppTemplate.value = auto.activeAppTemplate || '📁 {app}';
    if (els.autoActiveAppTitle) els.autoActiveAppTitle.checked = auto.activeAppShowTitle !== false;
    if (els.pomodoroWork) els.pomodoroWork.value = (auto.pomodoro && auto.pomodoro.workMin) || 25;
    if (els.pomodoroBreak) els.pomodoroBreak.value = (auto.pomodoro && auto.pomodoro.breakMin) || 5;
    if (els.pomodoroCycles) els.pomodoroCycles.value = (auto.pomodoro && auto.pomodoro.cycles) || 4;
    // Restore pomodoro box visibility if a session is running
    wickedRP.getPomodoroStatus().then((s) => updatePomodoroBox(s)).catch(() => {});
    scheduleRules = auto.scheduleRules || [];
    renderScheduleRules();
    gameRules = auto.gameRules || [];
    renderGameRules();
  } catch (e) {
    console.warn('Automations load failed:', e.message);
  }
}

function renderGameRules() {
  const list = els.gameRulesList;
  if (!list) return;
  list.innerHTML = '';
  if (gameRules.length === 0) {
    list.innerHTML = '<p class="field-hint" style="padding:10px 0;">No game rules yet. Add a process name below to auto-set a presence when that game runs.</p>';
    return;
  }
  gameRules.forEach((rule) => {
    const item = document.createElement('div');
    item.className = 'game-rule-item';
    item.innerHTML = `
      <div class="game-rule-info">
        <div class="game-rule-process">${escapeHtml(rule.process)}</div>
        <div class="game-rule-activity">${escapeHtml(rule.details || '')}${rule.state ? ' — ' + escapeHtml(rule.state) : ''}</div>
      </div>
      <button class="btn-danger-sm" title="Remove rule">Remove</button>
    `;
    item.querySelector('button').addEventListener('click', () => {
      gameRules = gameRules.filter((r) => r.id !== rule.id);
      renderGameRules();
    });
    list.appendChild(item);
  });
}

async function saveAutomationsNow() {
  await wickedRP.saveAutomations({
    gameDetect: els.autoGameToggle.checked,
    idleDetect: els.autoIdleToggle.checked,
    mediaDetect: els.autoMediaToggle.checked,
    idleThresholdMin: parseInt(els.autoIdleMin.value, 10) || 10,
    idleActivity: {
      details: els.autoIdleDetails.value.trim() || 'Away',
      state: els.autoIdleState.value.trim(),
    },
    mediaTemplate: els.autoMediaTemplate.value.trim() || '🎵 {title}',
    mediaShareButton: els.autoMediaShareToggle ? els.autoMediaShareToggle.checked : false,
    mediaAppMode: els.autoMediaAppMode ? els.autoMediaAppMode.value : 'all',
    mediaAppList: els.autoMediaAppList ? els.autoMediaAppList.value.trim() : '',
    mediaShowPaused: els.autoMediaPausedToggle ? els.autoMediaPausedToggle.checked : false,
    mediaLyrics: els.autoMediaLyricsToggle ? els.autoMediaLyricsToggle.checked : false,
    mediaStickyPaused: els.autoMediaStickyToggle ? els.autoMediaStickyToggle.checked : false,
    mediaStickyMinutes: els.autoMediaStickyMin ? Math.max(0, parseInt(els.autoMediaStickyMin.value, 10) || 0) : 0,
    mediaPodcastMode: els.autoMediaPodcastMode ? els.autoMediaPodcastMode.value : 'show',
    mediaExcludeSongs: els.autoMediaExclude ? els.autoMediaExclude.value : '',
    mediaPlayerOverrides: els.autoMediaOverrides ? els.autoMediaOverrides.value : '',
    mediaCoverArt: els.autoMediaCoverToggle ? els.autoMediaCoverToggle.checked : false,
    mediaAnimatedArtwork: els.autoMediaArtworkToggle ? els.autoMediaArtworkToggle.checked : false,
    mediaArtworkOverrides: els.autoMediaArtwork ? els.autoMediaArtwork.value : '',
    schedulerEnabled: els.autoSchedulerToggle ? els.autoSchedulerToggle.checked : false,
    schedulerIntervalMin: els.autoSchedulerMin ? (parseInt(els.autoSchedulerMin.value, 10) || 30) : 30,
    scheduleEnabled: els.autoSchedTimeToggle ? els.autoSchedTimeToggle.checked : false,
    scheduleRules,
    rotationEnabled: els.autoRotationToggle ? els.autoRotationToggle.checked : false,
    rotationIntervalMin: els.autoRotationMin ? (parseInt(els.autoRotationMin.value, 10) || 15) : 15,
    rotationMessages: els.autoRotationMessages ? els.autoRotationMessages.value : '',
    batteryEnabled: els.autoBatteryToggle ? els.autoBatteryToggle.checked : false,
    batteryTemplate: els.autoBatteryTemplate ? els.autoBatteryTemplate.value.trim() : '🔋 {battery}%',
    breakReminderEnabled: els.autoBreakToggle ? els.autoBreakToggle.checked : false,
    breakReminderHours: els.autoBreakHours ? (parseInt(els.autoBreakHours.value, 10) || 2) : 2,
    activeAppEnabled: els.autoActiveAppToggle ? els.autoActiveAppToggle.checked : false,
    activeAppTemplate: els.autoActiveAppTemplate ? els.autoActiveAppTemplate.value.trim() : '📁 {app}',
    activeAppShowTitle: els.autoActiveAppTitle ? els.autoActiveAppTitle.checked : true,
    pomodoro: {
      workMin: els.pomodoroWork ? (parseInt(els.pomodoroWork.value, 10) || 25) : 25,
      breakMin: els.pomodoroBreak ? (parseInt(els.pomodoroBreak.value, 10) || 5) : 5,
      cycles: els.pomodoroCycles ? (parseInt(els.pomodoroCycles.value, 10) || 4) : 4,
    },
    weatherEnabled: els.autoWeatherToggle ? els.autoWeatherToggle.checked : false,
    weatherLat: els.autoWeatherLat ? els.autoWeatherLat.value.trim() : '',
    weatherLon: els.autoWeatherLon ? els.autoWeatherLon.value.trim() : '',
    weatherTemplate: els.autoWeatherTemplate ? els.autoWeatherTemplate.value.trim() : '🌍 {temp}°C — {desc}',
    statsEnabled: els.autoStatsToggle ? els.autoStatsToggle.checked : false,
    statsTemplate: els.autoStatsTemplate ? els.autoStatsTemplate.value.trim() : '💻 CPU {cpu}% | RAM {ram}%',
    gameRules,
  });
  showToast('Automations saved.', 'success');
}

function initAutomations() {
  const btnSaveAuto = document.getElementById('btn-save-automations');
  if (btnSaveAuto) btnSaveAuto.addEventListener('click', saveAutomationsNow);

  const btnAddRule = document.getElementById('btn-add-rule');
  if (btnAddRule) {
    btnAddRule.addEventListener('click', () => {
      const process = els.gameRuleProcess.value.trim();
      const details = els.gameRuleName.value.trim();
      if (!process || !details) {
        showToast('Enter a process name and an activity name.', 'error');
        return;
      }
      gameRules.push({
        id: 'rule-' + Date.now(),
        process,
        details,
        state: els.gameRuleState.value.trim(),
        largeImageKey: els.gameRuleImage.value.trim(),
      });
      els.gameRuleProcess.value = '';
      els.gameRuleName.value = '';
      els.gameRuleState.value = '';
      els.gameRuleImage.value = '';
      renderGameRules();
      showToast('Game rule added — remember to Save Automations.', 'success');
    });
  }

  const btnTestMedia = document.getElementById('btn-test-media');
  if (btnTestMedia) {
    btnTestMedia.addEventListener('click', async () => {
      btnTestMedia.disabled = true;
      btnTestMedia.textContent = 'Detecting...';
      try {
        const track = await wickedRP.getNowPlaying();
        const result = document.getElementById('media-test-result');
        if (track) {
          result.textContent = `♪ ${track.playbackStatus === 5 ? 'Paused' : 'Now playing'}: ${track.title} — ${track.artist}${track.album ? ' (' + track.album + ')' : ''}${track.app ? ' · via ' + track.app : ''}`;
          result.style.color = 'var(--success)';
        } else {
          result.textContent = 'Nothing playing right now (or your Windows version does not support detection).';
          result.style.color = 'var(--text-muted)';
        }
      } catch (e) {
        const result = document.getElementById('media-test-result');
        if (result) {
          result.textContent = 'Detection failed: ' + e.message;
          result.style.color = 'var(--danger)';
        }
      } finally {
        btnTestMedia.disabled = false;
        btnTestMedia.textContent = 'Test Now-Playing Detection';
      }
    });
  }

  const btnAddSchedule = document.getElementById('btn-add-schedule');
  if (btnAddSchedule) {
    btnAddSchedule.addEventListener('click', () => {
      const details = document.getElementById('schedule-details').value.trim();
      const start = document.getElementById('schedule-start').value;
      const end = document.getElementById('schedule-end').value;
      if (!details || !start || !end) {
        showToast('Enter a start time, end time, and activity name.', 'error');
        return;
      }
      const days = Array.from(document.querySelectorAll('#schedule-days input:checked')).map((c) => parseInt(c.value, 10));
      scheduleRules.push({
        id: 'sched-' + Date.now(),
        start,
        end,
        days,
        details,
        state: document.getElementById('schedule-state').value.trim(),
        largeImageKey: document.getElementById('schedule-image').value.trim(),
      });
      document.getElementById('schedule-details').value = '';
      document.getElementById('schedule-state').value = '';
      document.getElementById('schedule-image').value = '';
      renderScheduleRules();
      showToast('Schedule rule added — remember to Save Automations.', 'success');
    });
  }

  // Live automation mode chip
  const chip = document.getElementById('automation-mode-chip');
  if (chip) {
    const setChip = (status) => {
      const label = status.game ? `🎮 ${status.game}` :
        status.track ? `🎵 ${status.track.title}` :
        status.mode ? status.mode.charAt(0).toUpperCase() + status.mode.slice(1) : 'Manual';
      chip.textContent = 'Mode: ' + label;
    };
    wickedRP.onAutomationStatus(setChip);
    wickedRP.getAutomationStatus().then(setChip).catch(() => {});
  }
}

// ---------------------------------------------------------------- presence history
function fmtDuration(ms) {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

async function loadHistory() {
  try {
    const data = await wickedRP.getPresenceHistory();
    renderHistory(data.history || []);
  } catch (e) {
    console.warn('History load failed:', e.message);
  }
}

function renderHistory(history) {
  const list = document.getElementById('history-list');
  const empty = document.getElementById('empty-history');
  const statsCards = document.getElementById('stats-cards');
  if (!list || !empty || !statsCards) return;

  if (history.length === 0) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    statsCards.innerHTML = '';
    return;
  }
  empty.classList.add('hidden');

  // Aggregate time per activity
  const totals = {};
  history.forEach((h) => {
    const k = h.details || '—';
    totals[k] = (totals[k] || 0) + (h.durationMs || 0);
  });
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const totalTime = Object.values(totals).reduce((a, b) => a + b, 0);

  statsCards.innerHTML = `
    <div class="stat-card"><div class="stat-value">${top.length}</div><div class="stat-label">Activities</div></div>
    <div class="stat-card"><div class="stat-value">${fmtDuration(totalTime)}</div><div class="stat-label">Total Tracked</div></div>
    <div class="stat-card"><div class="stat-value">${fmtDuration(top[0] ? top[0][1] : 0)}</div><div class="stat-label">Top: ${escapeHtml(top[0] ? top[0][0] : '—')}</div></div>
  `;

  // Bar chart — time per activity
  const chartBars = document.getElementById('chart-bars');
  if (chartBars) {
    const max = top.length > 0 ? top[0][1] : 1;
    chartBars.innerHTML = top.map(([name, ms]) => {
      const pct = Math.max(4, Math.round((ms / max) * 100));
      return `
        <div class="chart-row">
          <div class="chart-name" title="${escapeHtml(name)}">${escapeHtml(name)}</div>
          <div class="chart-track"><div class="chart-fill" style="width:${pct}%"></div></div>
          <div class="chart-time">${fmtDuration(ms)}</div>
        </div>
      `;
    }).join('');
  }

  list.innerHTML = '';
  history.slice(0, 50).forEach((h) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    const when = new Date(h.startedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    item.innerHTML = `
      <div class="history-info">
        <div class="history-details">${h.live ? '<span class="live-dot">●</span> ' : ''}${escapeHtml(h.details || '—')}</div>
        <div class="history-meta">${escapeHtml(h.state || '')}${h.state ? ' • ' : ''}${when}</div>
      </div>
      <div class="history-duration">${fmtDuration(h.durationMs || 0)}</div>
    `;
    list.appendChild(item);
  });
}

function initHistory() {
  const btnClear = document.getElementById('btn-clear-history');
  if (btnClear) {
    btnClear.addEventListener('click', async () => {
      if (!confirm('Clear all presence history?')) return;
      await wickedRP.clearPresenceHistory();
      loadHistory();
      showToast('History cleared.', 'info');
    });
  }
}

// Countdown quick buttons — set start=now, end=now+X minutes
function initCountdownButtons() {
  document.querySelectorAll('.countdown-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mins = parseInt(btn.dataset.mins, 10) || 30;
      const nowSec = Math.floor(Date.now() / 1000);
      els.fieldStart.value = nowSec;
      els.fieldEnd.value = nowSec + mins * 60;
      updatePreview(readForm(), rpcConnected);
      showToast(`Countdown set — ends in ${mins} minutes.`, 'success');
    });
  });
}

// Restore default presets button
const btnRestorePresets = document.getElementById('btn-restore-presets');
if (btnRestorePresets) {
  btnRestorePresets.addEventListener('click', restoreDefaultPresets);
}

// Import from share code button
const btnImportCode = document.getElementById('btn-import-code');
if (btnImportCode) {
  btnImportCode.addEventListener('click', async () => {
    const code = prompt('Paste a share code:');
    if (code) await importShareCode(code);
  });
}

// Full backup export/import
function initBackup() {
  const btnExport = document.getElementById('btn-export-all');
  if (btnExport) {
    btnExport.addEventListener('click', async () => {
      const result = await wickedRP.exportAll();
      if (!result.success) { showToast('Export failed.', 'error'); return; }
      const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wicked-rp-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Full backup downloaded.', 'success');
    });
  }
  const btnImport = document.getElementById('btn-import-all');
  const fileInput = document.getElementById('import-all-file');
  if (btnImport && fileInput) {
    btnImport.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (evt) => {
        try {
          const data = JSON.parse(evt.target.result);
          const result = await wickedRP.importAll(data);
          if (result.success) {
            showToast('Backup restored — reloading app data.', 'success');
            setTimeout(() => location.reload(), 800);
          } else {
            showToast('Restore failed: ' + (result.error || 'invalid file'), 'error');
          }
        } catch (err) {
          showToast('Invalid backup file.', 'error');
        }
        e.target.value = '';
      };
      reader.readAsText(file);
    });
  }
}

// ---------------------------------------------------------------- customization (accent + reset)
function initCustomization() {
  const colorInput = document.getElementById('setting-accent-color');
  const btnClear = document.getElementById('btn-clear-accent');

  // Restore saved accent
  try {
    const saved = localStorage.getItem('wickedRP.accent');
    if (saved && colorInput) colorInput.value = saved;
  } catch (e) {}

  if (colorInput) {
    colorInput.addEventListener('input', (e) => {
      const color = e.target.value;
      try { localStorage.setItem('wickedRP.accent', color); } catch (err) {}
      applyCustomAccent();
      saveSettings({ accentColor: color });
    });
  }
  if (btnClear) {
    btnClear.addEventListener('click', () => {
      try { localStorage.removeItem('wickedRP.accent'); } catch (e) {}
      // Remove inline overrides so the theme takes over
      const root = document.documentElement;
      ['--accent', '--accent-hover', '--accent-glow', '--border-focus'].forEach((v) => root.style.removeProperty(v));
      if (colorInput) colorInput.value = '#ff3b30';
      showToast('Accent reset to theme color.', 'info');
      saveSettings({ accentColor: null });
    });
  }

  const btnReset = document.getElementById('btn-reset-defaults');
  if (btnReset) {
    btnReset.addEventListener('click', async () => {
      if (!confirm('Reset EVERYTHING to defaults? All settings, profiles, history and automations will be wiped.')) return;
      const result = await wickedRP.resetDefaults();
      if (result.success) {
        showToast('Reset complete — reloading.', 'success');
        setTimeout(() => location.reload(), 800);
      } else {
        showToast('Reset failed: ' + (result.error || 'unknown'), 'error');
      }
    });
  }
}

// Restore missing built-in presets (existing custom presets are kept)
async function restoreDefaultPresets() {
  const defaults = await wickedRP.getDefaultPresets();
  let added = 0;
  defaults.forEach((d) => {
    if (!presets.some((p) => p.id === d.id)) {
      presets.push(d);
      added++;
    }
  });
  if (added > 0) {
    await wickedRP.savePresets(presets);
    renderPresetGrid();
    showToast(`${added} preset(s) restored.`, 'success');
  } else {
    showToast('All built-in presets already exist.', 'info');
  }
}

// ---------------------------------------------------------------- pomodoro controls
function updatePomodoroBox(status) {
  if (!els.pomodoroStatusBox) return;
  els.pomodoroStatusBox.classList.toggle('hidden', !status.running);
  if (!status.running) return;
  const phaseEmoji = status.phase === 'work' ? '🍅 Focus' : '☕ Break';
  if (els.pomodoroPhase) els.pomodoroPhase.textContent = phaseEmoji;
  if (els.pomodoroCycle) els.pomodoroCycle.textContent = `Cycle ${status.cycle}/${status.cycles}`;
  if (status.endsAt) {
    const remaining = Math.max(0, status.endsAt - Date.now());
    if (els.pomodoroCountdown) {
      els.pomodoroCountdown.textContent = fmtDuration(remaining);
    }
  }
}

function initPomodoro() {
  const btnStart = document.getElementById('btn-pomodoro-start');
  const btnStop = document.getElementById('btn-pomodoro-stop');
  if (btnStart) {
    btnStart.addEventListener('click', async () => {
      const config = {
        workMin: parseInt(els.pomodoroWork.value, 10) || 25,
        breakMin: parseInt(els.pomodoroBreak.value, 10) || 5,
        cycles: parseInt(els.pomodoroCycles.value, 10) || 4,
      };
      const result = await wickedRP.startPomodoro(config);
      updatePomodoroBox(result.status);
      showToast('🍅 Focus session started — presence shows a live countdown.', 'success');
    });
  }
  if (btnStop) {
    btnStop.addEventListener('click', async () => {
      const result = await wickedRP.stopPomodoro();
      updatePomodoroBox(result.status);
      showToast('Pomodoro stopped — previous presence restored.', 'info');
    });
  }
  // Live countdown + phase updates
  wickedRP.onPomodoroStatus((s) => updatePomodoroBox(s));
  setInterval(async () => {
    try {
      const s = await wickedRP.getPomodoroStatus();
      updatePomodoroBox(s);
    } catch (e) { /* ignore */ }
  }, 1000);
}

// ---------------------------------------------------------------- share codes
function initShareCodes() {
  const list = document.getElementById('profiles-list');
  if (!list) return;

  // Delegate clicks on Share buttons
  list.addEventListener('click', async (e) => {
    const btn = e.target.closest('.profile-btn-share');
    if (!btn) return;
    const id = btn.dataset.id;
    const profile = profiles.find((p) => p.id === id);
    if (!profile) return;
    const code='WRP2.'+btoa(unescape(encodeURIComponent(JSON.stringify({v:2,n:profile.name,a:profile.activity})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    try {
      await navigator.clipboard.writeText(code);
      showToast('Share code copied — send it to a friend!', 'success');
    } catch (err) {
      showToast('Failed to copy share code.', 'error');
    }
  });
}

async function importShareCode(code) {
  try {
    let raw=code.trim(); if(raw.startsWith('WRP2.')) raw=raw.slice(5).replace(/-/g,'+').replace(/_/g,'/'); const json=decodeURIComponent(escape(atob(raw)));
    const data = JSON.parse(json);
    if (!data.n || !data.a || !(data.a.details||data.a.state)) throw new Error('bad code');
    const id = 'profile-' + Date.now();
    profiles.push({ id, name: data.n + ' (shared)', activity: data.a, createdAt: Date.now() });
    await saveSettings({ profiles });
    renderProfiles();
    showToast(`Imported "${data.n}" from share code.`, 'success');
  } catch (e) {
    showToast('Invalid share code.', 'error');
  }
}

// ---------------------------------------------------------------- helpers
async function saveSettings(partial) {
  await wickedRP.saveSettings(partial);
  if (partial.profiles) profiles = partial.profiles;
  if (partial.activeProfile !== undefined) activeProfileId = partial.activeProfile;
  if (partial.discordAppId !== undefined && els.discordAppId) els.discordAppId.value = partial.discordAppId;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    setTimeout(() => toast.remove(), 3000);
  }, 3000);
}

function storeSettingsFlag(key, value) { saveSettings({[key]:value}); }

// Editable profile name (updates the Discord profile preview instantly)
const dprofileNameInput = document.getElementById('dprofile-name-input');
const dprofileDisplayName = document.getElementById('dprofile-displayname');
const nameChangeToggle = document.getElementById('name-change-toggle');
const nameChangeOn = () => !!(nameChangeToggle && nameChangeToggle.checked);
if (nameChangeToggle) { try { nameChangeToggle.checked = localStorage.getItem('wickedRP.nameChangeEnabled')==='1'; } catch(e){}
  if (dprofileNameInput) dprofileNameInput.disabled = !nameChangeToggle.checked;
  nameChangeToggle.addEventListener('change', () => { try{localStorage.setItem('wickedRP.nameChangeEnabled', nameChangeToggle.checked?'1':'0');}catch(e){}
    if (dprofileNameInput) dprofileNameInput.disabled = !nameChangeToggle.checked;
    showToast(nameChangeToggle.checked?'Name changes ON':'Name changes OFF — username protected','info'); }); }
if (dprofileNameInput && dprofileDisplayName) {
  dprofileNameInput.addEventListener('input', () => {
    if (!nameChangeOn()) return;
    dprofileDisplayName.textContent = dprofileNameInput.value.trim() || 'Your Name';
  });
  // Restore saved preview name
  try {
    const savedName = localStorage.getItem('wickedRP.displayName');
    if (savedName && nameChangeOn()) {
      dprofileNameInput.value = savedName;
      dprofileDisplayName.textContent = savedName;
    }
  } catch (e) {}
  dprofileNameInput.addEventListener('change', () => {
    if (!nameChangeOn()) return;
    try { localStorage.setItem('wickedRP.displayName', dprofileNameInput.value); } catch (e) {}
  });
}

// Editable profile preview fields (name, pronouns, about me)
const dprofilePronouns = document.getElementById('dprofile-pronouns-input');
const dprofileAbout = document.getElementById('dprofile-about-input');
[dprofilePronouns, dprofileAbout].forEach((field) => {
  if (!field) return;
  // Add a small live-preview badge in the profile card
  field.addEventListener('input', () => {
    try {
      if (field.id === 'dprofile-pronouns-input') {
        localStorage.setItem('wickedRP.pronouns', field.value);
      } else if (field.id === 'dprofile-about-input') {
        localStorage.setItem('wickedRP.about', field.value);
      }
    } catch (e) {}
  });
  // Restore saved values
  try {
    const key = field.id === 'dprofile-pronouns-input' ? 'wickedRP.pronouns' : 'wickedRP.about';
    const saved = localStorage.getItem(key);
    if (saved) field.value = saved;
  } catch (e) {}
});


// ---------------------------------------------------------------- enhance
let enhanceData=null;
function applyCustomCss(css){let el=document.getElementById('wicked-custom-css');if(!el){el=document.createElement('style');el.id='wicked-custom-css';document.head.appendChild(el);}el.textContent=css||'';}
async function initEnhance(){
  try{enhanceData=await wickedRP.getEnhancements();}catch(e){return;}
  const en=enhanceData.enhancements||{};const $=id=>document.getElementById(id);
  if($('enh-anim-rotation'))$('enh-anim-rotation').checked=!!en.animatedRotationEnabled;
  if($('enh-anim-urls'))$('enh-anim-urls').value=en.animatedUrls||'';
  if($('enh-anim-min'))$('enh-anim-min').value=en.animatedRotationMin||5;
  if($('enh-anim-shuffle'))$('enh-anim-shuffle').checked=!!en.animatedShuffle;
  if($('enh-anim-slot'))$('enh-anim-slot').value=en.animatedSlot||'large';
  if($('enh-coding'))$('enh-coding').checked=!!en.codingPresenceEnabled;
  if($('enh-coding-template'))$('enh-coding-template').value=en.codingTemplate||'💻 {app} — {title}';
  if($('enh-hotkey-toggle'))$('enh-hotkey-toggle').value=en.hotkeys?.toggle||'';
  if($('enh-hotkey-clear'))$('enh-hotkey-clear').value=en.hotkeys?.clear||'';
  if($('enh-api-token-on'))$('enh-api-token-on').checked=!!en.apiTokenEnabled;
  if($('enh-api-token'))$('enh-api-token').value=en.apiToken||'';
  if($('enh-webhook-on'))$('enh-webhook-on').checked=!!en.webhookEnabled;
  if($('enh-webhook-url'))$('enh-webhook-url').value=en.webhookUrl||'';
  if($('enh-custom-css'))$('enh-custom-css').value=en.customCss||'';
  applyCustomCss(en.customCss||'');
  const tg=$('enh-templates');if(tg){tg.innerHTML='';(enhanceData.templates||[]).forEach(t=>{const b=document.createElement('button');b.type='button';b.className='preset-card';b.innerHTML=`<span class="preset-name">${escapeHtml(t.group)} · ${escapeHtml(t.name)}</span>`;
    b.addEventListener('click',()=>{writeForm(t.activity);updatePreview(readForm(),rpcConnected);showView('presence');showToast(`Template "${t.name}" loaded — review and Apply.`,'info');});tg.appendChild(b);});}
  const bg=$('enh-buttons');if(bg){bg.innerHTML='';(enhanceData.buttons||[]).forEach(pr=>{const b=document.createElement('button');b.className='btn btn-outline';b.textContent=pr.label;
    b.addEventListener('click',()=>{if(!els.fieldBtn1Label.value){els.fieldBtn1Label.value=pr.label;els.fieldBtn1Url.value=pr.url;}else{els.fieldBtn2Label.value=pr.label;els.fieldBtn2Url.value=pr.url;}updatePreview(readForm(),rpcConnected);showToast('Button preset added.','success');});bg.appendChild(b);});}
  const th=$('enh-themes');if(th){th.innerHTML='';(enhanceData.themes||[]).forEach(t=>{const b=document.createElement('button');b.className='btn btn-outline';b.textContent=t.name;b.addEventListener('click',()=>{applyTheme(t.id);saveSettings({theme:t.id});});th.appendChild(b);});}
  const qbox=$('enh-quick');if(qbox){qbox.innerHTML='';const items=[...(enhanceData.more?.quick||[]),enhanceData.more?.seasonal].filter(Boolean);
    items.forEach(q=>{const b=document.createElement('button');b.className='btn btn-outline';b.textContent=q.name;
      b.addEventListener('click',()=>{writeForm(q.activity);updatePreview(readForm(),rpcConnected);showView('presence');showToast(q.name+' loaded — review and Apply.','info');});qbox.appendChild(b);});}
  const moreApply=async(action,opts,label)=>{const r=await wickedRP.moreTool(action,opts);
    if(r.success){writeForm(r.activity);updatePreview(readForm(),rpcConnected);showView('presence');showToast(label+' loaded — edit links/text, then Apply.','success');}
    else showToast(r.error||'Failed','error');};
  $('btn-more-countdown')?.addEventListener('click',()=>moreApply('countdown',{title:'Big drop',at:Date.now()+86400000},'Countdown'));
  $('btn-more-goal')?.addEventListener('click',()=>moreApply('goal',{label:'Members',current:750,goal:1000},'Goal'));
  $('btn-more-promo')?.addEventListener('click',()=>moreApply('promo',{server:'WickzLeakz'},'Server promo'));
  $('btn-more-shop')?.addEventListener('click',()=>moreApply('shop',{product:'New drop'},'Shop drop'));
  let lastMusicShare='';
  $('btn-more-music')?.addEventListener('click',async()=>{const opts={url:$('enh-music-url').value.trim(),
    title:$('enh-music-title')?.value.trim()||'',artist:$('enh-music-artist')?.value.trim()||'',
    durationSec:Number($('enh-music-duration')?.value)||0};
   const r=await wickedRP.moreTool('music',opts);
   if(r.success){lastMusicShare=r.shareText||'';writeForm(r.activity);updatePreview(readForm(),rpcConnected);
    showView('presence');showToast((r.service||'Music')+' presence loaded — review, then Apply. Pills open the song playing.','success');}
   else showToast(r.error||'Failed','error');});
  $('btn-copy-music-share')?.addEventListener('click',async()=>{
   if(!lastMusicShare){showToast('Build the music presence first, then copy the share text.','info');return;}
   try{await navigator.clipboard.writeText(lastMusicShare);showToast('Share text copied — paste it in any Discord channel.','success');}
   catch(e){showToast('Copy failed: '+e.message,'error');}});
  $('btn-lint')?.addEventListener('click',async()=>{const r=await wickedRP.lintPresence(readForm());
    $('enh-lint-result').textContent=`Score ${r.score}/100 (${r.grade})`+(r.issues.length?' — '+r.issues.join(' '):' — perfect card.');});
  $('btn-browse-assets')?.addEventListener('click',async()=>{
    const out=$('enh-asset-result'),grid=$('enh-asset-grid');
    out.textContent='Asking Discord…';grid.innerHTML='';
    const r=await wickedRP.browseAssets($('enh-asset-appid').value.trim());
    out.textContent=r.message||r.error||'Done.';
    (r.assets||[]).forEach(a=>{const b=document.createElement('button');b.type='button';b.className='btn btn-outline';
      b.title=a.name+' — click: large image, Shift-click: small image';
      b.innerHTML=`<img src="${escapeHtml(a.url)}" alt="" style="width:48px;height:48px;object-fit:cover;border-radius:8px;display:block;margin:0 auto 4px">${escapeHtml(a.name.slice(0,24))}`;
      b.addEventListener('click',e=>{const field=e.shiftKey?els.fieldSmallImage:els.fieldLargeImage;
        field.value=a.name;updatePreview(readForm(),rpcConnected);showView('presence');
        showToast(`Asset "${a.name}" set as ${e.shiftKey?'small':'large'} image — Apply Presence.`,'success');});
      grid.appendChild(b);});});
  const refreshClips=async()=>{await loadMedia();const sel=$('enh-clip-file');if(sel){sel.innerHTML='';mediaList.filter(m=>m.isVideo||/\.gif$/i.test(m.name)).forEach(m=>{const o=document.createElement('option');o.value=m.name;o.textContent=m.name;sel.appendChild(o);});}};
  refreshClips();
  const animatedOk=u=>/^https:\/\/.+\.(gif|webp|avif)(\?|$)/i.test(u);
  const setAnimated=(field,url,label)=>{if(!animatedOk(url)){showToast('Paste a direct https GIF/WebP/AVIF URL.','error');return false;}
    field.value=url;const img=$('enh-gif-preview');img.src=url;img.style.display='block';
    updatePreview(readForm(),rpcConnected);showToast(label+' animated image set — Apply Presence to go live.','success');return true;};
  $('btn-gif-apply')?.addEventListener('click',()=>{if(setAnimated(els.fieldLargeImage,$('enh-gif-url').value.trim(),'Large'))showView('presence');});
  $('btn-gif-small-apply')?.addEventListener('click',()=>{if(setAnimated(els.fieldSmallImage,$('enh-gif-small-url').value.trim(),'Small'))showView('presence');});
  $('btn-gif-both-apply')?.addEventListener('click',()=>{const a=setAnimated(els.fieldLargeImage,$('enh-gif-url').value.trim(),'Large');
    const b=setAnimated(els.fieldSmallImage,$('enh-gif-small-url').value.trim(),'Small');if(a||b)showView('presence');});
  $('btn-clip-button')?.addEventListener('click',()=>{const url=$('enh-clip-url').value.trim();
    if(!/^https:\/\//i.test(url)){showToast('Paste an https clip/video link.','error');return;}
    if(!els.fieldBtn1Url.value||/Watch Clip/.test(els.fieldBtn1Label.value)){els.fieldBtn1Label.value='🎬 Watch Clip';els.fieldBtn1Url.value=url;}
    else{els.fieldBtn2Label.value='🎬 Watch Clip';els.fieldBtn2Url.value=url;}
    updatePreview(readForm(),rpcConnected);showView('presence');showToast('Watch Clip pill button added — Apply Presence.','success');});
  $('enh-gif-url')?.addEventListener('input',e=>{const img=$('enh-gif-preview');if(/^https:\/\//.test(e.target.value)){img.src=e.target.value;img.style.display='block';}});
  $('btn-clip-convert')?.addEventListener('click',async()=>{const filename=$('enh-clip-file').value;if(!filename){showToast('Upload a clip in Media Manager first.','error');return;}
    $('enh-clip-result').textContent='Converting…';const r=await wickedRP.convertClip({filename,start:Number($('enh-clip-start').value)||0,duration:Number($('enh-clip-dur').value)||5,width:Number($('enh-clip-width').value)||512,fps:Number($('enh-clip-fps').value)||15});
    $('enh-clip-result').textContent=r.success?`Created ${r.file} (${r.gif?.frames||'?'} frames, ${r.gif?.width}×${r.gif?.height}). Host it publicly, paste its https URL above.`:(r.error||'Conversion failed');
    if(r.success){mediaList=r.mediaList||mediaList;refreshClips();}});
  $('btn-gif-inspect')?.addEventListener('click',async()=>{const filename=$('enh-clip-file').value;if(!filename)return;const r=await wickedRP.inspectMedia(filename);
    $('enh-clip-result').textContent=r.gif?`${r.name}: ${r.gif.width}×${r.gif.height}, ${r.gif.frames} frames, ${(r.size/1024).toFixed(0)} KB. ${r.gif.warnings.join(' ')}`:(r.error||'Not a GIF');});
  $('btn-css-apply')?.addEventListener('click',async()=>{const r=await wickedRP.saveEnhancements({customCss:$('enh-custom-css').value});if(r.success){applyCustomCss(r.enhancements.customCss);showToast('Custom CSS applied.','success');}else showToast(r.error,'error');});
  const cssBox=$('enh-css-presets');if(cssBox){cssBox.innerHTML='';(enhanceData.cssPresets||[]).forEach(pr=>{
    const b=document.createElement('button');b.className='btn btn-outline';b.textContent='🎨 '+pr.name;
    b.addEventListener('click',async()=>{$('enh-custom-css').value=pr.css;
      const r=await wickedRP.saveEnhancements({customCss:pr.css});
      if(r.success){applyCustomCss(r.enhancements.customCss);showToast(pr.name+' CSS theme applied.','success');}
      else showToast(r.error,'error');});cssBox.appendChild(b);});}
  $('btn-css-copy')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('enh-custom-css').value);showToast('CSS copied.','success');}catch(e){showToast('Copy failed: '+e.message,'error');}});
  $('btn-css-clear')?.addEventListener('click',async()=>{$('enh-custom-css').value='';
    const r=await wickedRP.saveEnhancements({customCss:''});
    if(r.success){applyCustomCss('');showToast('Custom CSS cleared.','success');}});
  if($('enh-saved-appids'))$('enh-saved-appids').value=en.savedAppIds||'';
  const facBox=$('enh-factory');if(facBox){facBox.innerHTML='';(enhanceData.factoryPresets||[]).forEach(fp=>{
    const b=document.createElement('button');b.className='btn btn-outline';
    b.textContent=(fp.factory?'🏭 ':'⭐ ')+fp.name;b.title='Use Application ID '+fp.appId;
    b.addEventListener('click',()=>{els.discordAppId.value=fp.appId;
      showToast(fp.name+' ID loaded — hit Connect to use it.','success');});facBox.appendChild(b);});}
  // Local-only soundboard: files play on this PC, object URLs never uploaded.
  const soundPlayers=[];
  const stopSounds=()=>{soundPlayers.forEach(a=>{try{a.pause();a.currentTime=0;}catch(e){}});soundPlayers.length=0;};
  $('btn-sound-stop')?.addEventListener('click',stopSounds);
  $('enh-sound-files')?.addEventListener('change',e=>{
    const grid=$('enh-sound-grid');grid.innerHTML='';stopSounds();
    [...e.target.files].slice(0,60).forEach(f=>{
      if(!/\.(mp3|wav|ogg|m4a|flac|webm)$/i.test(f.name))return;
      const url=URL.createObjectURL(f);
      const b=document.createElement('button');b.className='btn btn-outline';
      b.textContent='🔊 '+f.name.replace(/\.[a-z0-9]+$/i,'').replace(/[-_]+/g,' ').slice(0,40);
      b.addEventListener('click',async()=>{const a=new Audio(url);
        a.volume=Math.min(1,Math.max(0,(Number($('enh-sound-volume')?.value)||80)/100));
        const sink=$('enh-sound-output')?.value;
        if(sink&&typeof a.setSinkId==='function'){try{await a.setSinkId(sink);}catch(e){showToast('Output routing failed: '+e.message,'error');}}
        soundPlayers.push(a);a.play().catch(err=>showToast('Could not play: '+err.message,'error'));});
      grid.appendChild(b);});
    if(grid.children.length)showToast(grid.children.length+' sound(s) loaded — click to play on this PC.','success');});

  // ---- Harvest round 3 builders (coding / watch / lastfm / activity / stats) ----
  $('btn-more-coding')?.addEventListener('click',()=>moreApply('coding',
    {title:$('enh-code-title').value.trim(),hideFile:$('enh-code-hide-file')?.checked,
     hideWorkspace:$('enh-code-hide-ws')?.checked},'Coding presence'));
  $('btn-more-watch')?.addEventListener('click',()=>moreApply('watch',
    {title:$('enh-watch-title').value.trim(),kind:$('enh-watch-kind').value,
     season:$('enh-watch-season').value,episode:$('enh-watch-episode').value,
     progressPct:$('enh-watch-progress').value,minimal:$('enh-watch-minimal')?.checked},'Watching presence'));
  $('btn-more-lastfm')?.addEventListener('click',()=>moreApply('lastfm',
    {username:$('enh-lastfm-user').value.trim(),artist:$('enh-lastfm-artist').value.trim(),
     title:$('enh-lastfm-title').value.trim()},'Last.fm card'));
  $('btn-more-activity')?.addEventListener('click',()=>moreApply('activity',
    {app:$('enh-act-app').value.trim(),title:$('enh-act-title').value.trim(),
     idleMinutes:Number($('enh-act-idle').value)||0,witty:$('enh-act-witty')?.checked,
     seed:Date.now()},'App activity'));
  const copyStats=async fmt=>{const r=await wickedRP.statsExport(fmt);
    try{await navigator.clipboard.writeText(r.text);
      showToast(`Stats copied (${r.summary.count} entries, ${r.summary.totalMinutes} min).`,'success');}
    catch(e){showToast('Copy failed: '+e.message,'error');}};
  $('btn-stats-csv')?.addEventListener('click',()=>copyStats('csv'));
  $('btn-stats-json')?.addEventListener('click',()=>copyStats('json'));
  // ---- Harvest round 4 builders (live / focus / calendar / game / weather / packs) ----
  $('btn-more-live')?.addEventListener('click',()=>moreApply('live',
    {platform:$('enh-live-platform').value,channel:$('enh-live-channel').value.trim(),
     title:$('enh-live-title').value.trim(),url:$('enh-live-url').value.trim()},'LIVE presence'));
  $('btn-more-focus')?.addEventListener('click',()=>moreApply('focus',
    {task:$('enh-focus-task').value.trim(),minutes:25},'Focus presence'));
  $('btn-more-break')?.addEventListener('click',()=>moreApply('focus',
    {breakMode:true,minutes:5},'Break presence'));
  $('btn-more-calendar')?.addEventListener('click',()=>moreApply('calendar',
    {title:$('enh-cal-title').value.trim(),
     startsAt:Date.now()+(Number($('enh-cal-mins').value)||60)*60000},'Event presence'));
  $('btn-more-game')?.addEventListener('click',()=>moreApply('game',
    {game:$('enh-game-name').value.trim(),mode:$('enh-game-mode').value.trim()},'Game session'));
  $('btn-more-weather')?.addEventListener('click',()=>moreApply('weather',
    {city:$('enh-weather-city').value.trim(),temp:$('enh-weather-temp').value,
     condition:$('enh-weather-cond').value.trim()},'Weather presence'));
  $('btn-pack-export')?.addEventListener('click',async()=>{
    const r=await wickedRP.profilePackExport();
    $('enh-pack-text').value=JSON.stringify(r.pack,null,2);
    try{await navigator.clipboard.writeText($('enh-pack-text').value);
      showToast('Profile pack copied — share the JSON anywhere.','success');}
    catch(e){showToast('Pack shown below — copy it manually.','info');}});
  $('btn-pack-import')?.addEventListener('click',async()=>{
    const r=await wickedRP.profilePackImport($('enh-pack-text').value.trim());
    showToast(r.success?`Imported ${r.imported} profile(s) from "${r.name}".`:(r.error||'Import failed'),
      r.success?'success':'error');});
  $('btn-browser-import')?.addEventListener('click',()=>moreApply('browserImport',
    {payload:$('enh-pack-text').value.trim()},'Browser media presence'));
  // ---- Gaps round: live sync, pack files, snippet/winget copy ----
  $('btn-lastfm-live')?.addEventListener('click',()=>moreApply('lastfmLive',
    {username:$('enh-lastfm-user').value.trim(),apiKey:$('enh-lastfm-key').value.trim()},'Last.fm live'));
  $('btn-media-live')?.addEventListener('click',()=>moreApply('mediaLive',
    {kind:$('enh-media-kind').value,base:$('enh-media-base').value.trim(),
     token:$('enh-media-token').value.trim()},'Now watching live'));
  $('btn-obs-live')?.addEventListener('click',()=>moreApply('obs',
    {obsRunning:$('enh-obs-running')?.checked,streamActive:$('enh-obs-live')?.checked,
     scene:$('enh-obs-scene').value.trim(),platform:$('enh-live-platform').value,
     channel:$('enh-live-channel').value.trim(),title:$('enh-live-title').value.trim(),
     url:$('enh-live-url').value.trim()},'OBS live card'));
  $('btn-ics')?.addEventListener('click',()=>moreApply('ics',
    {text:$('enh-ics-text').value},'Calendar presence'));
  const copyToolText=async(action,label)=>{const r=await wickedRP.moreTool(action,{});
    if(!r.success){showToast(r.error||'Failed','error');return;}
    $('enh-pack-text').value=r.text;
    try{await navigator.clipboard.writeText(r.text);showToast(label+' copied.','success');}
    catch(e){showToast(label+' shown in the pack box — copy it manually.','info');}};
  $('btn-browser-snippet')?.addEventListener('click',()=>copyToolText('browserSnippet','Browser sync snippet'));
  $('btn-winget')?.addEventListener('click',()=>copyToolText('winget','Winget manifest'));
  $('btn-pack-download')?.addEventListener('click',async()=>{
    const r=await wickedRP.profilePackExport();
    const blob=new Blob([JSON.stringify(r.pack,null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='wicked-rp-profile-pack.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000);
    showToast('Profile pack file downloaded.','success');});
  $('enh-pack-file')?.addEventListener('change',async e=>{
    const f=e.target.files&&e.target.files[0];if(!f)return;
    const text=await f.text();$('enh-pack-text').value=text;
    const r=await wickedRP.profilePackImport(text);
    showToast(r.success?`Imported ${r.imported} profile(s) from file.`:(r.error||'Import failed'),
      r.success?'success':'error');e.target.value='';});
  // ---- Harvest round 5 life cards (reading/workout/lfg/commissions/…) ----
  const h5=()=>({title:$('enh-h5-title').value.trim(),sub:$('enh-h5-sub').value.trim(),
    num:$('enh-h5-num').value,url:$('enh-h5-url').value.trim()});
  $('btn-more-reading')?.addEventListener('click',()=>{const o=h5();
    moreApply('reading',{title:o.title,author:o.sub,page:o.num,url:o.url},'Reading presence');});
  $('btn-more-workout')?.addEventListener('click',()=>{const o=h5();
    moreApply('workout',{exercise:o.title,minutes:o.num},'Workout presence');});
  $('btn-more-lfg')?.addEventListener('click',()=>{const o=h5();
    moreApply('lfg',{game:o.title,rank:o.sub,max:o.num,have:1,joinUrl:o.url},'LFG card');});
  $('btn-more-commissions')?.addEventListener('click',()=>{const o=h5();
    moreApply('commissions',{skill:o.title,priceFrom:o.sub,slotsOpen:o.num,url:o.url},'Commissions card');});
  $('btn-more-tournament')?.addEventListener('click',()=>{const o=h5();
    moreApply('tournament',{name:o.title,opponent:o.sub,url:o.url},'Tournament card');});
  $('btn-more-mood')?.addEventListener('click',()=>{const o=h5();
    moreApply('mood',{level:o.num,label:o.title,note:o.sub},'Mood card');});
  $('btn-more-travel')?.addEventListener('click',()=>{const o=h5();
    moreApply('travel',{to:o.title,from:o.sub,departMins:o.num},'Travel card');});
  $('btn-more-clock')?.addEventListener('click',()=>{const o=h5();
    moreApply('clock',{city:o.title,available:o.sub,utcOffset:o.num},'World clock card');});
  $('btn-more-creative')?.addEventListener('click',()=>{const o=h5();
    moreApply('creative',{project:o.title,tool:o.sub,url:o.url},'Creative presence');});
  $('btn-more-linkbio')?.addEventListener('click',()=>{const o=h5();
    moreApply('linkbio',{headline:o.title,tagline:o.sub,
      links:o.url?[{label:'🔗 Open Link',url:o.url}]:[]},'Link-in-bio card');});
  // ---- Soundboard -> Discord via virtual cable output picker ----
  const guideOl=(id,items)=>{const el=$(id);if(el)el.innerHTML=(items||[]).map(x=>`<li>${escapeHtml(x)}</li>`).join('');};
  guideOl('enh-sound-guide',enhanceData.soundGuide);guideOl('enh-mic-guide',enhanceData.micGuide);
  const refreshSoundOutputs=async()=>{
    const sel=$('enh-sound-output'),out=$('enh-sound-route');if(!sel)return;
    let devices=[];
    try{devices=await navigator.mediaDevices.enumerateDevices();}catch(e){}
    const saved=localStorage.getItem('wicked-sound-output')||'';
    const sinkOk=typeof HTMLMediaElement!=='undefined'&&'setSinkId' in HTMLMediaElement.prototype;
    const route=await wickedRP.soundboardRoute({devices:devices.map(d=>({kind:d.kind,deviceId:d.deviceId,label:d.label})),savedId:saved,sinkOk});
    sel.innerHTML='<option value="">Default output (this PC only)</option>';
    devices.filter(d=>d.kind==='audiooutput').forEach(d=>{
      const o=document.createElement('option');o.value=d.deviceId;
      o.textContent=(/vb-audio|cable|voicemeeter|virtual/i.test(d.label)?'🎧 ':'🔊 ')+(d.label||'Audio output');
      sel.appendChild(o);});
    if(route.picked&&route.picked.virtual)sel.value=route.picked.deviceId;
    else if(saved)sel.value=saved;
    if(out)out.textContent=(route.ready?'✅ ':'ℹ️ ')+route.message;};
  $('btn-sound-refresh')?.addEventListener('click',refreshSoundOutputs);
  $('enh-sound-output')?.addEventListener('change',e=>{
    localStorage.setItem('wicked-sound-output',e.target.value);refreshSoundOutputs();});
  refreshSoundOutputs();
  // ---- Profile Customization Studio + VFX ----
  const prof=enhanceData.profile||{};let pickedGradient=(prof.gradients||[])[0];
  const gradBox=$('enh-profile-gradients');
  if(gradBox)(prof.gradients||[]).forEach(g=>{const b=document.createElement('button');
    b.className='btn btn-outline';b.textContent=g.name;b.style.background=g.css;b.style.color='#fff';
    b.addEventListener('click',()=>{pickedGradient=g;
      if($('enh-profile-accent'))$('enh-profile-accent').value=g.accent;applyProfileStudio();});
    gradBox.appendChild(b);});
  const fillSelect=(id,items)=>{const el=$(id);if(el)el.innerHTML=(items||[]).map(x=>`<option value="${x.id}">${escapeHtml(x.name)}</option>`).join('');};
  fillSelect('enh-profile-frame',prof.frames);fillSelect('enh-profile-namestyle',prof.nameStyles);
  fillSelect('enh-vfx-mode',prof.vfxModes);
  if($('enh-vfx-mode'))$('enh-vfx-mode').value='party';
  const bioBox=$('enh-profile-bios');
  if(bioBox)(prof.bios||[]).forEach(bio=>{const b=document.createElement('button');
    b.className='btn btn-outline';b.textContent=bio.name;
    b.addEventListener('click',async()=>{const r=await wickedRP.profilePack({bioId:bio.id,
      vars:{server:'WickzLeakz',project:'Wicked RP',shop:'Wicked Shop',game:'the grind',name:$('enh-profile-name').value||'John'}});
      if($('enh-profile-bio'))$('enh-profile-bio').value=r.bio||'';applyProfileStudio();});
    bioBox.appendChild(b);});
  const statusBox=$('enh-profile-statuses');
  if(statusBox)(prof.statusPacks||[]).forEach(pack=>{(pack.statuses||[]).forEach(st=>{
    const b=document.createElement('button');b.className='btn btn-outline';b.textContent=st;
    b.addEventListener('click',()=>{writeForm({type:4,state:st});updatePreview(readForm(),rpcConnected);
      showView('presence');showToast('Status loaded — Apply Presence.','info');});
    statusBox.appendChild(b);});});
  async function currentPack(){return wickedRP.profilePack({
    name:$('enh-profile-name')?.value||'',gradient:pickedGradient?.id,
    accent:$('enh-profile-accent')?.value,frame:$('enh-profile-frame')?.value,
    nameStyle:$('enh-profile-namestyle')?.value,bio:$('enh-profile-bio')?.value||'',
    vfxMode:$('enh-vfx-mode')?.value||'party',
    vfxIntensity:(Number($('enh-vfx-intensity')?.value)||100)/100});}
  async function applyProfileStudio(){
    const r=await currentPack();const pack=r.pack;const card=document.getElementById('discord-profile-card');
    if(card){const banner=card.querySelector('.dprofile-banner');
      if(banner)banner.style.background=pack.gradientCss;
      card.style.setProperty('--profile-accent',pack.accent);
      const avatar=card.querySelector('.dprofile-avatar');
      if(avatar)avatar.style.boxShadow=pack.frameCss;
      card.className=card.className.replace(/\bvfx-\S+/g,'').trim();
      if(pack.vfx.className)card.classList.add(pack.vfx.className);
      Object.entries(pack.vfx.vars).forEach(([k,v])=>card.style.setProperty(k,v));
      const dn=document.getElementById('dprofile-displayname');
      if(dn&&pack.styledName)dn.textContent=pack.styledName;}
    const out=$('enh-profile-result');
    if(out)out.textContent=`${pack.styledName||'Profile'} · ${pack.gradient} · frame ${pack.frame} · VFX ${pack.vfx.mode} — live on the 3D preview.`;
    return pack;}
  $('btn-profile-apply')?.addEventListener('click',async()=>{await applyProfileStudio();
    showView('presence');showToast('Profile style + VFX applied to the live preview.','success');});
  $('enh-vfx-mode')?.addEventListener('change',applyProfileStudio);
  $('enh-vfx-intensity')?.addEventListener('input',applyProfileStudio);
  $('enh-profile-frame')?.addEventListener('change',applyProfileStudio);
  $('enh-profile-accent')?.addEventListener('input',applyProfileStudio);
  const copyText=async(text,label)=>{try{await navigator.clipboard.writeText(text);
    showToast(label+' copied.','success');}catch(e){showToast('Copy failed: '+e.message,'error');}};
  $('btn-profile-copy-pack')?.addEventListener('click',async()=>{
    const pack=await applyProfileStudio();copyText(JSON.stringify(pack,null,2),'Profile pack');});
  $('btn-profile-copy-bio')?.addEventListener('click',()=>copyText($('enh-profile-bio').value,'Bio'));
  $('btn-profile-copy-name')?.addEventListener('click',async()=>{
    const pack=await applyProfileStudio();copyText(pack.styledName,'Styled name');});
  $('btn-webhook-test')?.addEventListener('click',async()=>{await saveEnhance();const r=await wickedRP.testWebhook();showToast(r.success?'Webhook sent.':'Webhook failed: '+(r.error||r.status),r.success?'success':'error');});
  $('btn-save-enhance')?.addEventListener('click',saveEnhance);
  try{const pl=await wickedRP.listPlugins();const dir=$('enh-plugins-dir');if(dir)dir.textContent='Plugins folder: '+(pl.dir||'');
    const box=$('enh-plugins');if(box){box.innerHTML='';(pl.plugins||[]).forEach(plug=>{const d=document.createElement('div');d.innerHTML=`<b>${escapeHtml(plug.name)}</b> ${escapeHtml(plug.version||'')} ${plug.error?escapeHtml(plug.error):''}`;
      (plug.templates||[]).forEach(t=>{const b=document.createElement('button');b.className='btn btn-outline';b.textContent=t.name;b.addEventListener('click',()=>{writeForm(t.activity);updatePreview(readForm(),rpcConnected);showView('presence');});d.appendChild(b);});box.appendChild(d);});
      if(!(pl.plugins||[]).length)box.textContent='No plugins yet.';}}catch(e){}
}
async function saveEnhance(){const $=id=>document.getElementById(id);const r=await wickedRP.saveEnhancements({
  animatedRotationEnabled:$('enh-anim-rotation')?.checked,animatedUrls:$('enh-anim-urls')?.value,animatedRotationMin:Number($('enh-anim-min')?.value)||5,
  animatedShuffle:$('enh-anim-shuffle')?.checked,animatedSlot:$('enh-anim-slot')?.value||'large',
  codingPresenceEnabled:$('enh-coding')?.checked,codingTemplate:$('enh-coding-template')?.value,
  hotkeys:{toggle:$('enh-hotkey-toggle')?.value,clear:$('enh-hotkey-clear')?.value},
  apiTokenEnabled:$('enh-api-token-on')?.checked,apiToken:$('enh-api-token')?.value,
  webhookEnabled:$('enh-webhook-on')?.checked,webhookUrl:$('enh-webhook-url')?.value,customCss:$('enh-custom-css')?.value,
  savedAppIds:$('enh-saved-appids')?.value||''});
  if(r.success){applyCustomCss(r.enhancements.customCss);showToast('Enhance saved. Hotkeys apply after restart.','success');}else showToast(r.error||'Save failed','error');return r;}


// ---------------------------------------------------------------- auto-update
function renderUpdate(st){
  if(!st) return;
  const banner=document.getElementById('update-banner');
  const bt=document.getElementById('update-banner-text');
  const txt=document.getElementById('update-status-text');
  const ver=document.getElementById('update-current-version');
  const dl=document.getElementById('btn-update-download');
  const inst=document.getElementById('btn-update-install');
  const now=document.getElementById('btn-update-now');
  if(ver) ver.textContent='v'+(st.currentVersion||'');
  if(txt) txt.textContent=st.text||'';
  if(dl) dl.classList.toggle('hidden', st.phase!=='available');
  if(inst) inst.classList.toggle('hidden', st.phase!=='ready');
  const showBanner=(st.phase==='available'||st.phase==='ready') && st.notify;
  if(banner){ banner.classList.toggle('hidden', !showBanner); banner.style.display=showBanner?'flex':'none'; }
  if(bt) bt.textContent=st.phase==='ready' ? ('⬆️ Wicked RP v'+st.version+' downloaded — restart to install') : ('⬆️ Update available: Wicked RP v'+st.version);
  if(now) now.textContent=st.phase==='ready' ? 'Restart & install' : 'Update now';
}
function initUpdates(){
  if(!wickedRP.getUpdateStatus) return;
  wickedRP.getUpdateStatus().then(renderUpdate).catch(()=>{});
  if(wickedRP.onUpdateStatus) wickedRP.onUpdateStatus(renderUpdate);
  const on=(id,fn)=>{const el=document.getElementById(id); if(el) el.addEventListener('click',fn);};
  on('btn-update-check',async()=>renderUpdate(await wickedRP.checkForUpdates()));
  on('btn-update-download',async()=>renderUpdate(await wickedRP.downloadUpdate()));
  on('btn-update-install',async()=>renderUpdate(await wickedRP.installUpdate()));
  on('btn-update-now',async()=>{const st=await wickedRP.getUpdateStatus(); renderUpdate(st.phase==='ready'?await wickedRP.installUpdate():await wickedRP.downloadUpdate());});
  on('btn-update-later',async()=>renderUpdate(await wickedRP.dismissUpdate()));
}

// ---------------------------------------------------------------- init
document.querySelectorAll('[data-open-url]').forEach(el=>el.addEventListener('click',e=>{e.preventDefault();wickedRP.openUrl(el.dataset.openUrl);}));
document.querySelectorAll('[data-show-view]').forEach(el=>el.addEventListener('click',()=>{showView(el.dataset.showView);loadMedia();}));
(async () => {
  try {
    els.activityTypeSelect.innerHTML = ACTIVITY_TYPES.map((a) => `<option value="${a.id}">${a.icon} ${t('activityTypes')[a.id]}</option>`).join('');
    autoApplyPending = true;
    await loadSettings(); const fv=document.getElementById('footer-version'); if(fv){const st=await wickedRP.getStoredSettings(); fv.textContent='v'+(st.appVersion||'');}
    await loadProfiles();
    await loadPresetsData();
    initThemes();
    initTranslations();
    initAutomations();
    loadAutomations();
    initHistory();
    initCountdownButtons();
    initBackup();
    initCustomization();
    initPomodoro();
    initShareCodes();
    initEnhance();
    initUpdates();
    loadHistory();
    showView('presence');
    updatePreview(readForm(), rpcConnected);
    updateGettingStartedCard();


    // Check if first run
    const settings = await wickedRP.getStoredSettings();
    if (profiles.length === 0 && !settings.firstRunCompleted) {
      openModal(els.firstRunModal);
      initFirstRun();
    } else if (profiles.length === 0) {
      // Show getting started card
      els.gettingStartedCard.classList.remove('hidden');
    }
  } catch (err) {
    console.error('Init error:', err);
    showToast(t('failedToInitialize') + ': ' + err.message, 'error');
  }
})();

// contextBridge already exposes wickedRP as a read-only global — reassigning throws.
// showView is exposed for inline onclick handlers.
try {
  window.showView = showView;
} catch (e) { /* ignore */ }

// Presence health + apply-all toggle (off by default)
(function(){const btn=document.getElementById('btn-presence-health');const out=document.getElementById('presence-health-out');
 if(btn&&out)btn.addEventListener('click',async()=>{try{const h=await wickedRP.presenceHealth();
  out.innerHTML=(h.healthy?'✅ Healthy':'⚠️ Needs attention')+'<br>'+[...(h.ok||[]).map(s=>'✓ '+escapeHtml(s)),...(h.issues||[]).map(s=>'• '+escapeHtml(s))].join('<br>');}
 catch(e){out.textContent='Health check failed: '+e.message;}});
 const t=document.getElementById('apply-all-accounts');
 if(t){wickedRP.getStoredSettings().then(s=>{t.checked=s&&s.applyAllAccounts===true;}).catch(()=>{});
  t.addEventListener('change',async()=>{await saveAccountSelection(selectedDiscordTypes,selectedDiscordType,t.checked);
   showToast(t.checked?'Presence will apply to ALL connected accounts':'Presence applies to selected accounts only','info');});}
 const allBtn=document.getElementById('btn-accounts-all');
 if(allBtn)allBtn.addEventListener('click',async()=>{const sync=await wickedRP.getAccountSync();
   const ids=sync.accounts.filter(a=>a.connected).map(a=>a.id);
   if(!ids.length){showToast('No connected accounts yet.','error');return;}
   await saveAccountSelection(ids,selectedDiscordType);showToast(`Selected ${ids.length} connected account(s).`,'success');});
 const resyncBtn=document.getElementById('btn-accounts-resync');
 if(resyncBtn)resyncBtn.addEventListener('click',async()=>{resyncBtn.disabled=true;resyncBtn.textContent='↻ Resyncing…';
   try{const r=await wickedRP.resyncAccounts();if(r.sync)applyAccountSync(r.sync);renderDiscordInstances();
    showToast('Account names resynced from Discord.','success');}
   catch(e){showToast('Resync failed: '+e.message,'error');}
   resyncBtn.disabled=false;resyncBtn.textContent='↻ Resync account names';});})();

// ===== Live 3D preview: tilt, drag-spin, auto-rotate, full view =====
(function(){
  const scene=document.getElementById('preview-3d-scene');
  const card=document.getElementById('discord-profile-card');
  const toggle=document.getElementById('preview-3d-toggle');
  const spin=document.getElementById('preview-spin-toggle');
  const expand=document.getElementById('btn-preview-expand');
  const viewMode=document.getElementById('preview-view-mode');
  const compact=document.getElementById('preview-compact');
  if(!scene||!card)return;
  const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced&&toggle)toggle.checked=false;
  let dragging=false,dragX=0,dragY=0,baseY=0,baseX=0,spinAngle=0,spinTimer=null;
  function apply(rx,ry,glareX,glareY){
    card.style.transform=`rotateX(${rx}deg) rotateY(${ry}deg)`;
    card.style.boxShadow=`${-ry*1.4}px ${18+rx}px 44px rgba(0,0,0,.55)`;
    card.style.setProperty('--glare-x',glareX+'%');
    card.style.setProperty('--glare-y',glareY+'%');
  }
  function reset(){scene.classList.remove('tilting');baseX=0;baseY=0;apply(0,0,50,50);}
  scene.addEventListener('pointermove',e=>{
    if(!toggle||!toggle.checked)return;
    const r=scene.getBoundingClientRect();if(!r.width)return;
    const x=((e.clientX-r.left)/r.width)*2-1;
    const y=((e.clientY-r.top)/r.height)*2-1;
    scene.classList.add('tilting');
    if(dragging){
      baseY=Math.max(-55,Math.min(55,baseY+(e.clientX-dragX)*0.35));
      baseX=Math.max(-35,Math.min(35,baseX-(e.clientY-dragY)*0.25));
      dragX=e.clientX;dragY=e.clientY;
      apply(baseX,baseY,(x+1)/2*100,(y+1)/2*100);
    }else{
      apply(-y*13,x*15,(x+1)/2*100,(y+1)/2*100);
    }
  });
  scene.addEventListener('pointerdown',e=>{dragging=true;dragX=e.clientX;dragY=e.clientY;});
  window.addEventListener('pointerup',()=>{dragging=false;});
  scene.addEventListener('pointerleave',()=>{if(!dragging&&!(spin&&spin.checked))reset();});
  if(toggle)toggle.addEventListener('change',()=>{if(!toggle.checked)reset();});
  if(spin)spin.addEventListener('change',()=>{
    clearInterval(spinTimer);spinTimer=null;
    if(spin.checked&&!reduced){
      spinTimer=setInterval(()=>{
        if(dragging||(toggle&&!toggle.checked))return;
        spinAngle=(spinAngle+1.2)%360;
        const ry=Math.sin(spinAngle*Math.PI/180)*22;
        const rx=Math.cos(spinAngle*Math.PI/180)*7;
        scene.classList.add('tilting');
        apply(rx,ry,50+ry*1.6,50-rx*2);
      },50);
    }else reset();
  });
  if(expand)expand.addEventListener('click',()=>{
    const panel=scene.closest('.preview-panel');if(!panel)return;
    const full=panel.classList.toggle('preview-full');
    expand.textContent=full?'✕ Exit full view':'⛶ Full view';
    if(full)showToast('Full live 3D view — move your mouse, drag to spin, Esc to exit.','info');
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    const panel=scene.closest('.preview-panel');
    if(panel&&panel.classList.contains('preview-full')){
      panel.classList.remove('preview-full');
      if(expand)expand.textContent='⛶ Full view';
    }
  });
  if(viewMode)viewMode.addEventListener('change',()=>{
    const mode=viewMode.value;
    if(compact)compact.hidden=(mode==='profile');
    scene.style.display=(mode==='profile')?'':'none';
    if(mode!=='profile'&&typeof readForm==='function')updatePreview(readForm(),rpcConnected);
  });
})();
