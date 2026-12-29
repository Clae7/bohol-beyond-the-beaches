// Homepage: builds the destination cards from data.js
// Cards sit in a Bootstrap grid: 1 column on phones, 2 on tablets, 3 on desktop.
const grid = document.getElementById("card-grid");

destinations.forEach(function (place) {
  const col = document.createElement("div");
  col.className = "col";

  const card = document.createElement("article");
  card.className = "dest-card h-100";

  const img = document.createElement("img");
  img.src = place.photo;
  img.alt = place.name;
  img.loading = "lazy";
  // If the photo file is missing, hide the broken icon and keep the seafoam block
  img.onerror = function () { img.style.visibility = "hidden"; };

  const body = document.createElement("div");
  body.className = "dest-card-body";

  const title = document.createElement("h3");
  title.textContent = place.name;

  const loc = document.createElement("p");
  loc.className = "place";
  loc.textContent = place.location;

  const desc = document.createElement("p");
  desc.className = "desc";
  desc.textContent = place.description;

  const link = document.createElement("a");
  link.className = "bb-btn";
  link.href = "map.html#" + place.id;
  link.textContent = "See on map";

  body.append(title, loc, desc, link);
  card.append(img, body);
  col.appendChild(card);
  grid.appendChild(col);
});