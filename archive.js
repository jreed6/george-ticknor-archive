"use strict";

const kindNames = {
  home: "Residence",
  visit: "Visit",
  life: "Life event",
  work: "Work",
  family: "Family"
};

const kindFilters = {
  home: "Residences",
  visit: "Visits",
  life: "Life events",
  work: "Work",
  family: "Family"
};

const evidenceNames = {
  stated: "Stated",
  inferred: "Inferred",
  family: "Family testimony",
  editorial: "Editorial"
};

const photos = [
  {
    image: 45,
    caption: "Grandpa George with four of his great-grandchildren. From left to right, Jacob, Neva, MaryLynn, and Kathleen.",
    alt: "George Ticknor posing with four of his great-grandchildren",
    doc: 15,
    page: 1,
    feature: { width: 600, height: 832 }
  },
  {
    image: 168,
    caption: "A family gathering",
    alt: "A group portrait of the family",
    doc: 42,
    page: 1,
    feature: { width: 915, height: 700 }
  },
  { image: 150, caption: "George and Neva", alt: "A young George and Neva standing together at the beach", doc: 37, page: 1, crop: "50% 34%" },
  { image: 19, caption: "George and Neva in later years", alt: "George and Neva in later years", doc: 9, page: 1 },
  { image: 153, caption: "Pop with Billy and George", alt: "Pop standing between Billy and George", doc: 38, page: 1, crop: "50% 27%" },
  { image: 69, caption: "Irla with Billy", alt: "Irla with Billy", doc: 20, page: 1 },
  { image: 12, caption: "Pop reading", alt: "Pop seated beside a lamp reading an open book", doc: 6, page: 1 },
  { image: 104, caption: "George and his brothers", alt: "George standing with his brothers", doc: 28, page: 1 },
  { image: 120, caption: "Bill and George sharpening, August 1937", alt: "Bill and George working at a sharpening wheel", doc: 31, page: 1 },
  { image: 72, caption: "Tinker and Trish", alt: "Tinker and Trish", doc: 21, page: 1, crop: "50% 0%" },
  { image: 59, caption: "George with Matt and Pat", alt: "George with Matt and Pat", doc: 18, page: 1 },
  { image: 115, caption: "George in The Pamlico News, 1992", alt: "Newspaper portrait of George wearing glasses and a jacket", doc: 30, page: 1, crop: "50% 34%" }
];

const byId = id => document.getElementById(id);
const collator = new Intl.Collator("en", { numeric: true });
const archive = window.ARCHIVE;
const initialStoryCount = 18;
const initialPlaceCount = 6;

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined && value !== null) node.textContent = value;
  return node;
}

function normal(value) {
  return String(value ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

function hasWords(haystack, query) {
  return query ? query.split(" ").every(word => haystack.includes(word)) : true;
}

function pdfUrl(doc, page) {
  const filename = archive?.docs?.[doc];
  return filename ? "pdf/" + encodeURIComponent(filename) + "#page=" + page : "";
}

function attachPdf(link, doc, page) {
  const url = pdfUrl(doc, page);
  if (!url) return;
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  link.title = "Open source PDF in a new tab";
}

function sourceLink(label, doc, page, className) {
  const link = element("a", className, label);
  attachPdf(link, doc, page);
  return link;
}

function button(label, className) {
  const control = element("button", className, label);
  control.type = "button";
  return control;
}

function fillOptions(select, pairs) {
  for (const [value, label] of pairs) {
    const option = element("option", "", label);
    option.value = value;
    select.append(option);
  }
}

function filterButtons(container, pairs, className, active, onSelect) {
  const buttons = [];
  for (const [value, label] of pairs) {
    const control = button(label, className);
    control.dataset.value = value;
    control.addEventListener("click", () => onSelect(value));
    container.append(control);
    buttons.push(control);
  }
  setActive(buttons, active);
  return buttons;
}

function setActive(buttons, selected) {
  for (const item of buttons) {
    item.setAttribute("aria-pressed", String(item.dataset.value === selected));
  }
}

function decadeOf(event) {
  return Number.isFinite(event.year) ? String(Math.floor(event.year / 10) * 10) : "undated";
}

function decadeLabel(decade) {
  return decade === "undated" ? "Date unspecified" : decade + "s";
}

function chapterOf(story) {
  return /^\d+\./.test(story.section) ? story.section.split(".")[0] : "opening";
}

function chapterLabel(chapter) {
  return chapter === "opening" ? "Opening pieces" : "Chapter " + chapter;
}

function makeEvents() {
  return archive.events.map((event, index) => ({
    ...event,
    id: "event-" + (index + 1),
    decade: decadeOf(event),
    search: normal([event.date, event.age, event.title, event.place, event.note, kindNames[event.kind], evidenceNames[event.certainty], ...event.refs.map(ref => ref[2])].join(" "))
  })).sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity));
}

function storyTitleForSource(stories, doc, page) {
  const story = stories.find(entry => entry.doc === doc && entry.start <= page && entry.end >= page);
  if (story) return story.title;
  const filename = archive.docs[doc] ?? "";
  return "The George Ticknor Archive" + (filename ? " · " + filename : "");
}

function eventCard(event, stories) {
  const card = element("article", "event");
  card.id = event.id;
  const time = element("div", "event-time");
  time.append(element("p", "event-date", event.date || "Date unspecified"));
  const age = event.age?.trim();
  if (age) {
    const badge = element("p", "event-age");
    badge.append(element("span", "", "George’s age"), element("strong", "", age.replace(/^ages?\s+/i, "")));
    time.append(badge);
  }
  const body = element("div", "event-body");
  const tags = element("div", "event-tags");
  tags.append(
    element("span", "tag kind-" + event.kind, kindNames[event.kind] ?? event.kind),
    element("span", "tag certainty certainty-" + event.certainty, evidenceNames[event.certainty] ?? event.certainty)
  );
  const heading = element("h3", "", event.title);
  heading.tabIndex = -1;
  body.append(tags, heading);
  if (event.place) body.append(element("p", "event-place", event.place));
  if (event.note) body.append(element("p", "event-note", event.note));
  if (event.refs?.length) {
    const sources = element("details", "event-sources");
    const count = event.refs.length;
    sources.append(element("summary", "", count === 1 ? "Read source" : "Read sources (" + count + ")"));
    const list = element("ul", "source-list");
    for (const [doc, page, quote] of event.refs) {
      const entry = element("li");
      const label = storyTitleForSource(stories, doc, page) + " · PDF p. " + page;
      entry.append(pdfUrl(doc, page) ? sourceLink(label, doc, page) : element("span", "", label));
      if (quote) entry.append(element("blockquote", "", quote));
      list.append(entry);
    }
    sources.append(list);
    body.append(sources);
  }
  card.append(time, body);
  return card;
}

function collectPlaces(events) {
  const groups = new Map();
  for (const event of events) {
    if (!event.place) continue;
    if (!groups.has(event.place)) groups.set(event.place, []);
    groups.get(event.place).push(event);
  }
  return Array.from(groups, ([name, entries]) => ({ name, entries }));
}

function addPlaces(events, onPlace, onHome) {
  const search = byId("place-search");
  const root = byId("places-list");
  const more = byId("show-places");
  const groups = collectPlaces(events).sort((a, b) => b.entries.length - a.entries.length || collator.compare(a.name, b.name));
  let showAll = false;

  function render() {
    const query = normal(search.value);
    const filtered = groups.filter(place => hasWords(normal(place.name), query));
    root.replaceChildren();
    if (!filtered.length) root.append(element("p", "empty-state", "No matching places."));
    const limit = showAll || query ? filtered.length : initialPlaceCount;
    for (const place of filtered.slice(0, limit)) {
      const control = button("", "place-item");
      const labels = [...new Set(place.entries.map(entry => kindNames[entry.kind]))].join(" · ");
      const arrow = element("span", "", "↗");
      arrow.setAttribute("aria-hidden", "true");
      const count = place.entries.length + (place.entries.length === 1 ? " entry" : " entries");
      control.append(element("strong", "", place.name), element("small", "", count + " · " + labels), arrow);
      control.addEventListener("click", () => onPlace(place.name));
      root.append(control);
    }
    more.hidden = Boolean(query) || filtered.length <= initialPlaceCount;
    more.textContent = showAll ? "Show fewer places ↑" : "Show all places ↓";
    more.setAttribute("aria-expanded", String(showAll));
  }

  search.addEventListener("input", render);
  more.setAttribute("aria-controls", "places-list");
  more.addEventListener("click", () => {
    showAll = !showAll;
    render();
  });
  render();

  const homes = events.filter(event => event.kind === "home");
  const eras = [
    ["Childhood clues", homes.filter(event => (event.year ?? 0) < 1930)],
    ["1930s onward", homes.filter(event => event.year >= 1930)]
  ];
  const homesRoot = byId("home-sequence");
  for (const [name, entries] of eras) {
    if (!entries.length) continue;
    const group = element("div", "home-group");
    group.append(element("h4", "", name));
    const list = element("ul", "home-grid");
    for (const event of entries) {
      const item = element("li");
      const control = button("", "home-card");
      const arrow = element("span", "", "↗");
      arrow.setAttribute("aria-hidden", "true");
      control.append(element("strong", "", event.place || event.title), element("small", "", event.date + " · " + evidenceNames[event.certainty]), arrow);
      control.addEventListener("click", () => onHome(event));
      item.append(control);
      list.append(item);
    }
    group.append(list);
    homesRoot.append(group);
  }
}

function addTimeline(events, stories) {
  const search = byId("event-search");
  const place = byId("event-place");
  const confidence = byId("event-confidence");
  const list = byId("timeline-list");
  const count = byId("event-count");
  const reset = byId("event-reset");
  const state = { kind: "", decade: "" };

  const placeNames = collectPlaces(events).map(group => group.name).sort(collator.compare);
  fillOptions(place, placeNames.map(name => [name, name]));
  fillOptions(confidence, Object.entries(evidenceNames));
  const decades = [...new Set(events.map(event => event.decade))];
  const kindButtons = filterButtons(byId("kind-filters"), [["", "All entries"], ...Object.entries(kindFilters)], "chip", "", value => {
    state.kind = value;
    render();
  });
  const decadeButtons = filterButtons(byId("decade-filters"), [["", "All years"], ...decades.map(decade => [decade, decadeLabel(decade)])], "decade", "", value => {
    state.decade = value;
    render();
  });

  function render() {
    const query = normal(search.value);
    const filtered = events.filter(event => (
      (!state.kind || event.kind === state.kind) &&
      (!state.decade || event.decade === state.decade) &&
      (!place.value || event.place === place.value) &&
      (!confidence.value || event.certainty === confidence.value) &&
      hasWords(event.search, query)
    ));
    const previous = new Set(Array.from(list.querySelectorAll("details[open]"), detail => detail.closest(".event").id));
    setActive(kindButtons, state.kind);
    setActive(decadeButtons, state.decade);
    reset.hidden = !(search.value || place.value || confidence.value || state.kind || state.decade);
    count.textContent = filtered.length === events.length
      ? events.length + " timeline entries"
      : filtered.length + " of " + events.length + " entries";
    list.replaceChildren();
    if (!filtered.length) {
      list.append(element("p", "empty-state", "No entries match these filters."));
      return;
    }
    let group;
    let period;
    for (const event of filtered) {
      if (event.decade !== period) {
        period = event.decade;
        group = element("div", "timeline-period");
        group.append(element("h3", "period-heading", decadeLabel(period)));
        list.append(group);
      }
      const card = eventCard(event, stories);
      if (previous.has(event.id)) card.querySelector("details").open = true;
      group.append(card);
    }
  }

  function clear() {
    state.kind = "";
    state.decade = "";
    search.value = "";
    place.value = "";
    confidence.value = "";
  }

  function goToTimeline() {
    const heading = byId("timeline-heading");
    heading.focus({ preventScroll: true });
    if (location.hash !== "#timeline") location.hash = "timeline";
    else byId("timeline").scrollIntoView();
  }

  function goToEvent(event) {
    clear();
    state.kind = "home";
    render();
    const card = byId(event.id);
    const sources = card.querySelector("details");
    if (sources) sources.open = true;
    card.querySelector("h3").focus({ preventScroll: true });
    if (location.hash !== "#" + event.id) location.hash = event.id;
    else card.scrollIntoView();
  }

  search.addEventListener("input", render);
  place.addEventListener("change", render);
  confidence.addEventListener("change", render);
  reset.addEventListener("click", () => {
    clear();
    render();
    search.focus();
  });
  byId("family-events").addEventListener("click", () => {
    clear();
    state.kind = "family";
    render();
    goToTimeline();
  });
  render();
  addPlaces(events, name => {
    clear();
    place.value = name;
    render();
    goToTimeline();
  }, goToEvent);
}

function addGallery() {
  const grid = byId("photo-grid");
  const feature = element("div", "gallery-feature");
  const dialog = byId("photo-dialog");
  const dialogImage = byId("dialog-image");
  const dialogSource = byId("dialog-source");
  for (const photo of photos) {
    const figure = element("figure", "gallery-photo");
    const trigger = button("", "photo-trigger");
    trigger.setAttribute("aria-label", "Enlarge photograph · " + photo.caption);
    trigger.setAttribute("aria-haspopup", "dialog");
    if (photo.crop) trigger.style.setProperty("--crop", photo.crop);
    const img = element("img");
    img.loading = "lazy";
    img.src = "img/" + photo.image + ".jpg";
    img.alt = photo.alt;
    if (photo.feature) {
      img.width = photo.feature.width;
      img.height = photo.feature.height;
    }
    trigger.append(img);
    const caption = element("figcaption", "", photo.caption);
    const source = sourceLink("View in collection ↗", photo.doc, photo.page, "photo-source");
    source.setAttribute("aria-label", "Open the source for " + photo.caption);
    caption.append(source);
    trigger.addEventListener("click", () => {
      byId("photo-dialog-title").textContent = photo.caption;
      dialogImage.src = img.src;
      dialogImage.alt = photo.alt;
      dialogSource.replaceChildren(sourceLink("Open source PDF · page " + photo.page + " ↗", photo.doc, photo.page, "photo-source"));
      dialog.showModal();
    });
    figure.append(trigger, caption);
    (photo.feature ? feature : grid).append(figure);
  }
  grid.append(feature);
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
}

function addCatalog(stories) {
  const search = byId("story-search");
  const chapter = byId("story-chapter");
  const list = byId("story-list");
  const count = byId("story-count");
  const reset = byId("story-reset");
  const more = byId("story-more");
  const chapters = [...new Set(stories.map(chapterOf))];
  let limit = initialStoryCount;
  fillOptions(chapter, chapters.map(value => [value, chapterLabel(value)]));

  function render() {
    const query = normal(search.value);
    const results = stories.filter(story => (
      (!chapter.value || chapterOf(story) === chapter.value) && hasWords(story.search, query)
    ));
    const shown = Math.min(limit, results.length);
    list.replaceChildren();
    reset.hidden = !(search.value || chapter.value);
    more.hidden = shown >= results.length;
    if (results.length === stories.length && shown >= results.length) {
      count.textContent = stories.length + " titled pieces";
    } else {
      count.textContent = "Showing " + shown + " of " + results.length + " " + (results.length === 1 ? "piece" : "pieces");
    }
    if (!results.length) {
      list.append(element("p", "empty-state", "No pieces match this search."));
      return;
    }
    const table = element("table", "story-table");
    table.setAttribute("aria-label", "Story catalog results");
    const head = element("thead");
    const headers = element("tr");
    for (const label of ["Section", "Title", "PDF pages"]) {
      const header = element("th", "", label);
      header.scope = "col";
      headers.append(header);
    }
    head.append(headers);
    const body = element("tbody");
    for (const story of results.slice(0, limit)) {
      const row = element("tr");
      const mark = element("td", "story-section", story.section);
      const title = element("td");
      title.append(sourceLink(story.title, story.doc, story.start, "story-title"));
      if (story.review) title.append(element("p", "story-review", story.review));
      const pageRange = story.start === story.end ? story.start : story.start + "–" + story.end;
      row.append(mark, title, element("td", "story-pages", pageRange));
      body.append(row);
    }
    table.append(head, body);
    list.append(table);
  }

  function refine() {
    limit = initialStoryCount;
    render();
  }

  search.addEventListener("input", refine);
  chapter.addEventListener("change", refine);
  reset.addEventListener("click", () => {
    search.value = "";
    chapter.value = "";
    refine();
    search.focus();
  });
  more.addEventListener("click", () => {
    const previouslyShown = list.querySelectorAll("tbody tr").length;
    limit += initialStoryCount;
    render();
    list.querySelectorAll("tbody tr")[previouslyShown]?.querySelector("a")?.focus();
  });
  render();
  archive.docs.forEach((filename, doc) => {
    const item = element("li");
    item.append(sourceLink(filename, doc, 1));
    byId("documents").append(item);
  });
}

if (archive?.events && archive?.stories && archive?.docs) {
  const stories = archive.stories.map(story => ({
    ...story,
    search: normal([story.title, story.section, story.review, chapterLabel(chapterOf(story)), story.text].join(" "))
  }));
  byId("edition-story-count").textContent = stories.length;
  byId("edition-doc-count").textContent = archive.docs.length;
  for (const link of document.querySelectorAll("[data-source-doc]")) {
    attachPdf(link, Number(link.dataset.sourceDoc), Number(link.dataset.sourcePage));
  }
  addTimeline(makeEvents(), stories);
  addCatalog(stories);
} else {
  byId("data-warning").hidden = false;
}
addGallery();
