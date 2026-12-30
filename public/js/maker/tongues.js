// The page's own small words, for people writing in another language. They follow the order in answers.js,
// and anything someone types over them wins. "In {city}" skips "it's", since some languages change it by the hour
export const TONGUES = {
  es: {
    iam: 'Soy {name}', made: 'Cosas que he hecho', work: 'Trabajos', writing: 'Textos', loves: 'Cosas que me encantan', stops: 'Cómo llegué aquí', jobs: 'Dónde he trabajado', school: 'Estudios',
    lately: 'Últimamente', find: 'Dónde encontrarme', time: '{time} en {city}', dear: 'Hola, {to}:', updated: 'Actualizado el {date}', no: 'Digo que no a', copy: 'Copiar correo', copied: 'Copiado', light: 'Claro u oscuro',
    ps: 'P. D.', replay: 'Repetir la firma', turn: 'Girar el emblema', enlarge: 'Ampliar la foto', close: 'Cerrar', day: 'Un día fuera', before: 'Antes', did: 'Lo que hice', after: 'Después', all: 'Todo', byYear: 'Por año', byKind: 'Por tipo',
    gazette: 'La Gaceta', classified: 'Anuncios clasificados', guide: 'Guía de campo', plate: 'Lámina', inspect: 'Ver de cerca', flip: 'Dar la vuelta a la tarjeta', weave: 'Tejer otro patrón',
    departures: 'Salidas', service: 'Servicio', status: 'Estado', now: 'Ahora', command: 'Escribe un comando', run: 'Ejecutar', sideA: 'Cara A', sideB: 'Cara B', pull: 'Sacar el disco',
    print: 'Imprimir', qdays: '¿Qué haces todo el día?', qown: '¿Y cuando el día es tuyo?', qask: '¿Y si a alguien le gusta esta página?',
  },
  fr: {
    iam: 'Moi, c’est {name}', made: 'Choses que j’ai faites', work: 'Projets', writing: 'Textes', loves: 'Ce que j’aime', stops: 'Mon parcours', jobs: 'Où j’ai travaillé', school: 'Études',
    lately: 'Ces temps-ci', find: 'Où me trouver', time: 'Il est {time} à {city}', dear: 'Bonjour {to},', updated: 'Mis à jour le {date}', no: 'Je dis non à', copy: 'Copier l’e-mail', copied: 'Copié', light: 'Clair ou sombre',
    ps: 'P.-S.', replay: 'Revoir la signature', turn: 'Tourner l’emblème', enlarge: 'Agrandir la photo', close: 'Fermer', day: 'Une journée dehors', before: 'Avant', did: 'Ce que j’ai fait', after: 'Après', all: 'Tout', byYear: 'Par année', byKind: 'Par type',
    gazette: 'La Gazette', classified: 'Petites annonces', guide: 'Guide de terrain', plate: 'Planche', inspect: 'Voir de près', flip: 'Retourner la carte', weave: 'Tisser un autre motif',
    departures: 'Départs', service: 'Service', status: 'État', now: 'Maintenant', command: 'Tape une commande', run: 'Lancer', sideA: 'Face A', sideB: 'Face B', pull: 'Sortir le disque',
    print: 'Imprimer', qdays: 'Tu fais quoi de tes journées ?', qown: 'Et quand la journée est à toi ?', qask: 'Et si quelqu’un aime cette page ?',
  },
  pt: {
    iam: 'Sou {name}', made: 'Coisas que fiz', work: 'Trabalhos', writing: 'Textos', loves: 'Coisas que adoro', stops: 'Como cheguei aqui', jobs: 'Onde trabalhei', school: 'Estudos',
    lately: 'Ultimamente', find: 'Onde me encontrar', time: '{time} em {city}', dear: 'Olá, {to},', updated: 'Atualizado em {date}', no: 'Digo não a', copy: 'Copiar e-mail', copied: 'Copiado', light: 'Claro ou escuro',
    ps: 'P.S.', replay: 'Rever a assinatura', turn: 'Girar o emblema', enlarge: 'Ampliar a foto', close: 'Fechar', day: 'Um dia lá fora', before: 'Antes', did: 'O que eu fiz', after: 'Depois', all: 'Tudo', byYear: 'Por ano', byKind: 'Por tipo',
    gazette: 'A Gazeta', classified: 'Classificados', guide: 'Guia de campo', plate: 'Prancha', inspect: 'Ver de perto', flip: 'Virar o cartão', weave: 'Tecer outro padrão',
    departures: 'Partidas', service: 'Serviço', status: 'Estado', now: 'Agora', command: 'Digite um comando', run: 'Executar', sideA: 'Lado A', sideB: 'Lado B', pull: 'Tirar o disco',
    print: 'Imprimir', qdays: 'O que você faz o dia todo?', qown: 'E quando o dia é seu?', qask: 'E se alguém gostar desta página?',
  },
  de: {
    iam: 'Ich bin {name}', made: 'Was ich gemacht habe', work: 'Arbeiten', writing: 'Texte', loves: 'Was ich liebe', stops: 'Wie ich hierherkam', jobs: 'Wo ich gearbeitet habe', school: 'Ausbildung',
    lately: 'In letzter Zeit', find: 'Hier findest du mich', time: 'Es ist {time} in {city}', dear: 'Hallo {to},', updated: 'Aktualisiert am {date}', no: 'Wozu ich Nein sage', copy: 'E-Mail kopieren', copied: 'Kopiert', light: 'Hell oder dunkel',
    ps: 'PS', replay: 'Unterschrift noch einmal', turn: 'Emblem drehen', enlarge: 'Foto vergrößern', close: 'Schließen', day: 'Ein Tag draußen', before: 'Vorher', did: 'Was ich getan habe', after: 'Nachher', all: 'Alles', byYear: 'Nach Jahr', byKind: 'Nach Art',
    gazette: 'Tagblatt', classified: 'Kleinanzeigen', guide: 'Naturführer', plate: 'Tafel', inspect: 'Genauer ansehen', flip: 'Karte umdrehen', weave: 'Ein anderes Muster weben',
    departures: 'Abfahrt', service: 'Verbindung', status: 'Status', now: 'Jetzt', command: 'Befehl eingeben', run: 'Ausführen', sideA: 'Seite A', sideB: 'Seite B', pull: 'Platte herausziehen',
    print: 'Drucken', qdays: 'Was machst du den ganzen Tag?', qown: 'Und wenn der Tag dir gehört?', qask: 'Und wenn jemandem diese Seite gefällt?',
  },
  it: {
    iam: 'Sono {name}', made: 'Cose che ho fatto', work: 'Lavori', writing: 'Scritti', loves: 'Cose che amo', stops: 'La mia strada fin qui', jobs: 'Dove ho lavorato', school: 'Studi',
    lately: 'Ultimamente', find: 'Dove trovarmi', time: '{time} a {city}', dear: 'Ciao {to},', updated: 'Ultimo aggiornamento {date}', no: 'Dico di no a', copy: 'Copia e-mail', copied: 'Copiato', light: 'Chiaro o scuro',
    ps: 'P.S.', replay: 'Rivedi la firma', turn: 'Gira l’emblema', enlarge: 'Ingrandisci la foto', close: 'Chiudi', day: 'Una giornata fuori', before: 'Prima', did: 'Cosa ho fatto', after: 'Dopo', all: 'Tutto', byYear: 'Per anno', byKind: 'Per tipo',
    gazette: 'La Gazzetta', classified: 'Annunci', guide: 'Guida da campo', plate: 'Tavola', inspect: 'Guarda da vicino', flip: 'Gira il biglietto', weave: 'Tessi un altro motivo',
    departures: 'Partenze', service: 'Servizio', status: 'Stato', now: 'Adesso', command: 'Scrivi un comando', run: 'Esegui', sideA: 'Lato A', sideB: 'Lato B', pull: 'Estrai il disco',
    print: 'Stampa', qdays: 'Cosa fai tutto il giorno?', qown: 'E quando la giornata è tua?', qask: 'E se a qualcuno piace questa pagina?',
  },
};
