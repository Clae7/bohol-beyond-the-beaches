// Shared destination data (used by the homepage and the map page).
// Put your photos in the "images" folder using these file names.
// Coordinates are [latitude, longitude]. Check them in Google Maps if you want to fine-tune.
// Revision 03: "group" is used by the category filters on the map page.
//   "photos" is the gallery list. Add more files to the images folder using the names shown
//   (for example chocolate-hills-2.jpg). Photos that do not exist are skipped automatically.
const destinations = [
  {
    id: "chocolate-hills",
    name: "Chocolate Hills",
    location: "Carmen, Bohol",
    category: "Nature",
    group: "Nature and Landscapes",
    coords: [9.8297, 124.1397],
    photo: "images/chocolate-hills.jpg",
    photos: ["images/chocolate-hills.jpg", "images/chocolate-hills-2.jpg", "images/chocolate-hills-3.jpg"],
    description: "More than a thousand grass-covered limestone mounds that turn brown in the dry season. The viewing deck in Carmen gives the widest view.",
    tip: "Go early in the day for clearer views."
  },
  {
    id: "man-made-forest",
    name: "Man-Made Forest",
    location: "Bilar, Bohol",
    category: "Nature",
    group: "Nature and Landscapes",
    coords: [9.6826, 124.0742],
    photo: "images/man-made-forest.jpg",
    photos: ["images/man-made-forest.jpg", "images/man-made-forest-2.jpg", "images/man-made-forest-3.jpg"],
    description: "A two-kilometer stretch of mahogany trees planted along the highway between Loboc and Bilar. The tall trees make a cool, shaded tunnel on the way to the Chocolate Hills.",
    tip: "Tour vans fill it up mid-morning. Early or late afternoon is quieter."
  },
  {
    id: "baclayon-church",
    name: "Baclayon Church",
    location: "Baclayon, Bohol",
    category: "Heritage",
    group: "Historical Landmarks",
    coords: [9.6224, 123.9136],
    photo: "images/baclayon-church.jpg",
    photos: ["images/baclayon-church.jpg", "images/baclayon-church-2.jpg", "images/baclayon-church-3.jpg"],
    description: "One of the oldest stone churches in the Philippines, built by Jesuit missionaries in the 1500s. A small museum sits beside it.",
    tip: "Dress modestly. It is still a working church."
  },
  {
    id: "balicasag-island",
    name: "Balicasag Island",
    location: "Near Panglao, Bohol",
    category: "Marine life",
    group: "Beaches and Islands",
    coords: [9.5167, 123.6833],
    photo: "images/balicasag-island.jpg",
    photos: ["images/balicasag-island.jpg", "images/balicasag-island-2.jpg", "images/balicasag-island-3.jpg"],
    description: "A small island and marine sanctuary reached by boat from Panglao. Snorkelers come for the coral wall and sea turtles.",
    tip: "Morning trips usually have calmer water."
  },
  {
    id: "hinagdanan-cave",
    name: "Hinagdanan Cave",
    location: "Dauis, Bohol",
    category: "Cave",
    group: "Caves and Natural Attractions",
    coords: [9.6204, 123.8040],
    photo: "images/hinagdanan-cave.jpg",
    photos: ["images/hinagdanan-cave.jpg", "images/hinagdanan-cave-2.jpg", "images/hinagdanan-cave-3.jpg"],
    description: "A limestone cave with a natural skylight and a clear underground pool. Stalactites hang from the ceiling above the water.",
    tip: "Wear shoes with good grip. The cave floor can be wet."
  }
];