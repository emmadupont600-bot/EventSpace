// ============================================================
// EventSpace — Démos & seed data
// Source unique pour la première initialisation du Store.
// Une fois sauvegardée dans localStorage, les données réelles
// prennent le pas. Toute modif faite via le Store y persiste.
// ============================================================

const DEMO_USERS = [
  {
    id: 1,
    role: 'particulier',
    email: 'user@demo.fr',
    password: 'demo1234',
    firstName: 'Sophie',
    lastName: 'Martin',
    phone: '+33 6 12 34 56 78',
    createdAt: '2025-09-12'
  },
  {
    id: 2,
    role: 'annonceur',
    email: 'annonceur@demo.fr',
    password: 'demo5678',
    firstName: 'Pierre',
    lastName: 'Dupont',
    phone: '+33 6 98 76 54 32',
    venueName: 'Espace Lumière',
    siret: '123 456 789 00012',
    iban: 'FR76 1234 5678 9012 3456 7890 123',
    createdAt: '2025-04-08'
  }
];

const VENUES = [
  {
    id: 1,
    ownerId: 2,
    name: 'Espace Lumière',
    type: 'Loft / Studio',
    address: '12 rue du Commerce, 75015 Paris',
    city: 'Paris',
    description: "Magnifique loft industriel de 300m² au cœur de Paris. Grandes baies vitrées, cuisine équipée, espace bar. Idéal pour séminaires, shootings et soirées privées.",
    price: 120,
    capacity: 80,
    rating: 4.8,
    reviewCount: 24,
    amenities: ['Sono professionnelle', 'Climatisation', 'Parking privé', 'Cuisine équipée', 'Wifi 1 Gbps', 'Projecteur 4K'],
    img: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&q=80',
    published: true
  },
  {
    id: 2,
    ownerId: 2,
    name: 'Rooftop Panorama',
    type: 'Rooftop',
    address: '8 avenue des Champs-Élysées, 75008 Paris',
    city: 'Paris',
    description: "Rooftop exclusif avec vue imprenable sur Paris. 150m² en plein air, parfait pour cocktails et cérémonies. Disponible jour et soir.",
    price: 250,
    capacity: 120,
    rating: 4.9,
    reviewCount: 41,
    amenities: ['Vue panoramique', 'Bar intégré', 'Éclairage ambiance', 'Mobilier inclus'],
    img: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=900&q=80',
    published: true
  },
  {
    id: 3,
    ownerId: 2,
    name: 'Manoir des Roses',
    type: 'Château / Manoir',
    address: '25 chemin des Vignes, 33000 Bordeaux',
    city: 'Bordeaux',
    description: "Manoir du XIXe siècle entouré de jardins à la française. Salle de réception pour 200 personnes, hébergement disponible sur demande.",
    price: 480,
    capacity: 200,
    rating: 4.7,
    reviewCount: 18,
    amenities: ['Jardins privatifs', 'Hébergement', 'Traiteur agréé', 'Parking 50 places', 'Sono & lumières'],
    img: 'https://images.unsplash.com/photo-1464817739973-0128fe77aaa1?w=900&q=80',
    published: true
  },
  {
    id: 4,
    ownerId: 2,
    name: 'Studio Nord',
    type: 'Studio / Galerie',
    address: '3 rue des Arts, 69001 Lyon',
    city: 'Lyon',
    description: "Studio artistique modulable, idéal pour shootings photo, événements créatifs et présentations. Lumière naturelle zénithale.",
    price: 75,
    capacity: 40,
    rating: 4.6,
    reviewCount: 12,
    amenities: ['Fond blanc & noir', 'Flash studio', 'Vestiaires', 'Kitchenette'],
    img: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=900&q=80',
    published: true
  },
  {
    id: 5,
    ownerId: 2,
    name: 'Jardin Secret',
    type: 'Jardin / Espace extérieur',
    address: '18 allée des Fleurs, 06000 Nice',
    city: 'Nice',
    description: "Jardin méditerranéen de 500m² en plein cœur de Nice. Pergola, fontaine, éclairage guirlandes. Ambiance unique pour mariages et fêtes.",
    price: 180,
    capacity: 150,
    rating: 4.9,
    reviewCount: 33,
    amenities: ['Pergola', 'Éclairage guirlandes', 'Cuisine extérieure', 'Tables & chaises incluses'],
    img: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=900&q=80',
    published: true
  },
  {
    id: 6,
    ownerId: 2,
    name: 'Salle Opéra',
    type: 'Salle de réception',
    address: '7 boulevard Haussmann, 75009 Paris',
    city: 'Paris',
    description: "Salle haussmannienne de prestige, parquet en chêne, moulures dorées, 220m². Accueil jusqu'à 150 personnes assis.",
    price: 350,
    capacity: 150,
    rating: 4.8,
    reviewCount: 29,
    amenities: ['Parquet chêne', 'Lustre cristal', 'Scène intégrée', 'Loges artistes', 'Sono & vidéo'],
    img: 'https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=900&q=80',
    published: true
  },
  {
    id: 7,
    ownerId: 2,
    name: 'Villa Bord de Mer',
    type: 'Plage / Mer',
    address: '42 promenade des Anglais, 06000 Nice',
    city: 'Nice',
    description: "Villa pieds dans l'eau avec accès privé à la plage. Terrasse 200m², piscine à débordement et coucher de soleil garanti.",
    price: 420,
    capacity: 100,
    rating: 4.9,
    reviewCount: 22,
    amenities: ['Accès plage privé', 'Piscine', 'Terrasse 200m²', 'Cuisine d\'été'],
    img: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=900&q=80',
    published: true
  },
  {
    id: 8,
    ownerId: 2,
    name: 'Cave des Vignerons',
    type: 'Cave / Chai',
    address: '5 chemin du Domaine, 21200 Beaune',
    city: 'Beaune',
    description: "Cave voûtée du XVIIIe siècle au cœur de la Bourgogne. Atmosphère unique, dégustation possible, idéal pour soirées d'entreprise haut de gamme.",
    price: 220,
    capacity: 60,
    rating: 4.7,
    reviewCount: 15,
    amenities: ['Cave voûtée', 'Dégustation incluse', 'Mobilier sur mesure', 'Parking'],
    img: 'https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=900&q=80',
    published: true
  }
];

const DEMO_RESERVATIONS = [
  { id: 1, venueId: 1, venueName: 'Espace Lumière', userId: 1, ownerId: 2, date: '2026-06-14', start: '18:00', end: '23:00', guests: 40, eventType: 'Anniversaire', status: 'confirmed', total: 600, createdAt: '2026-04-12T10:00:00Z' },
  { id: 2, venueId: 2, venueName: 'Rooftop Panorama', userId: 1, ownerId: 2, date: '2026-07-20', start: '19:00', end: '01:00', guests: 80, eventType: 'Soirée privée', status: 'pending', total: 1500, createdAt: '2026-05-02T18:30:00Z' },
  { id: 3, venueId: 5, venueName: 'Jardin Secret', userId: 1, ownerId: 2, date: '2026-05-10', start: '14:00', end: '20:00', guests: 60, eventType: 'Mariage', status: 'confirmed', total: 1080, createdAt: '2026-02-22T09:15:00Z' }
];

const DEMO_REVIEWS = [
  { id: 1, venueId: 1, userId: 1, author: 'Alice D.', rating: 5, text: "Lieu absolument magnifique, tout s'est passé parfaitement. L'équipe est très professionnelle.", date: '2026-03-15' },
  { id: 2, venueId: 1, userId: 1, author: 'Marc B.', rating: 5, text: 'Superbe espace, grande qualité. On a adoré la sono et le bar. À recommander !', date: '2026-02-28' },
  { id: 3, venueId: 1, userId: 1, author: 'Julie R.', rating: 4, text: 'Très bel endroit. Parking pratique. Seul bémol : quelques petits détails à améliorer dans la cuisine.', date: '2026-01-10' },
  { id: 4, venueId: 2, userId: 1, author: 'Hugo L.', rating: 5, text: "Vue à couper le souffle, soirée inoubliable. L'annonceur très attentionné.", date: '2026-04-02' },
  { id: 5, venueId: 5, userId: 1, author: 'Camille T.', rating: 5, text: "Mariage de rêve, le jardin est juste sublime. Merci pour cette journée magique !", date: '2026-05-18' }
];
