// The white house's library (0.1.399; Austin: "Once built, the player can learn all sorts of things about the add on in
// the library."). Its books are written from the add-on's own tables each time they are opened, so they stay true as
// the add-on grows: who moves in for what, what friendship gives, what the animals eat. No engine calls here.

const up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const chunk = (rows, n) => {
  const out = [];
  for (let i = 0; i < rows.length; i += n) out.push(rows.slice(i, i + n));
  return out;
};

/** The books: [{ title, pages: [text] }]. `o`: { residents, unlockWords, rewardsOf, species, rations, bonds, tierNames, house }. */
export function libraryBooks(o) {
  const g = o.bonds;
  const books = [];
  books.push({
    title: "Running a Zoo",
    pages: [
      ["§lFirst steps§r", "", "A Park Deed founds your zoo, and a Park Entrance Gate lets guests in.", "", "An exhibit is ground closed in all round, with a Keeper Gate in its edge. The Exhibit Clipboard tells you what an exhibit still needs before animals can go on show.", "", "Animals travel in carriers and crates. Bigger animals need bigger ones."].join("\n"),
      ["§lKeeping animals well§r", "", "Every species has its own food. Put the right ration in a feeder in the exhibit, and give them water.", "", "Animals want the right ground, room to move and things to do. A happy animal on show is what brings guests, and guests bring Zoo Coins.", "", "Litter Bins, Snack Stands, a Gift Shop and a Ticket Booth keep guests content and paying."].join("\n"),
      ["§lGrowing§r", "", "A Staff Room brings zookeepers who work the zoo for a wage. Pay them every park day.", "", "The Research Desk and the Zoo Workshop open new things to build.", "", "New neighbours move in as the zoo grows. Each one wants to see something different. The book The Neighbours says what."].join("\n"),
    ],
  });
  const people = o.residents.filter((r) => r.unlock);
  books.push({
    title: "The Neighbours",
    pages: chunk(people, 6).map((rows) => ["§lWho moves in, and for what§r", "", ...rows.map((r) => `§l${r.name}§r${r.occupation ? ` §7(${r.occupation})§r` : ""}\n${up(o.unlockWords(r.unlock))}.\n`)].join("\n")),
  });
  const givers = o.residents.map((r) => ({ r, at: [...new Set(o.rewardsOf(r).map((x) => x.at))].sort((a, b) => a - b) })).filter((x) => x.at.length);
  books.push({
    title: "Friendship",
    pages: [
      ["§lMaking friends§r", "", `Friendship runs from 0 to ${g.max}.`, "", ...o.tierNames.map((n, i) => `${n}: from ${g.tiers[i]}`), "", `The first chat of a day is worth about ${g.talk}. A gift they like is worth about ${g.liked}, any other gift ${g.neutral}, and one they dislike costs ${Math.abs(g.disliked)}. One gift a day each.`, "", `From ${o.tierNames[g.followFrom]} they will follow you.`].join("\n"),
      ...chunk(givers, 12).map((rows) => ["§lWho gives something, and at what friendship§r", "", ...rows.map((x) => `${x.r.name}: ${x.at.join(", ")}`)].join("\n")),
    ],
  });
  const diets = new Map();
  for (const s of o.species) for (const t of s.dietTags ?? []) diets.set(t, (diets.get(t) ?? 0) + 1);
  const foods = new Map();
  for (const f of Object.values(o.rations)) if (!foods.has(f.diet)) foods.set(f.diet, f.label);
  const dietRows = [...diets].sort((a, b) => b[1] - a[1]).map(([t, n]) => `${foods.get(t) ?? up(t.replace(/_/g, " "))}: ${n} species`);
  const from = (k) => o.species.filter((s) => s.origin === k).length;
  books.push({
    title: "The Animals",
    pages: [
      ["§lWhat there is to keep§r", "", `${o.species.length} species can live in a zoo.`, "", `${from("vanilla")} are the world's own animals and monsters.`, `${from("custom_overworld")} more come from the Overworld and the lands beyond it.`, `${from("custom_nether")} come from the Nether.`, `${from("custom_end")} come from the End.`, "", "The Field Journal notes every species you have looked at closely."].join("\n"),
      ...chunk(dietRows, 14).map((rows) => ["§lWhat they eat§r", "", ...rows].join("\n")),
    ],
  });
  books.push({
    title: "Other Worlds",
    pages: [
      ["§lDoors to other places§r", "", "Some neighbours know the way to places beyond the three worlds. Become their friend and they will tell you how to build the door.", "", "Jack knows a sky full of islands and fish.", "Carrot knows where the rabbits hold their great contest.", "Amanda knows Silex, a small world of quartzite and tunnels.", "Dr. Foss knows the moon Acufend.", "Darian and Chasm know the Void."].join("\n"),
    ],
  });
  if (o.house) {
    books.push({
      title: "This White House",
      pages: [["§lThe white house§r", "", "Teddy the mayor called for it, so that the town's president would have a fitting place to work.", "", o.house.by === "teddy" ? "Teddy built it, for the love of the game." : "You built it yourself.", o.house.day !== undefined ? `It was finished on day ${o.house.day}.` : "", "", "It took 64 quartz blocks, 64 bookshelves, 640 planks, 20 paintings, 10 blocks of gold, a lectern and a path of brick."].join("\n")],
    });
  }
  return books;
}
