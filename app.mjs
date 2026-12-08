// SPDX-License-Identifier: AGPL-3.0-or-later
import {calculate, numerology, utcDate} from './engine.mjs';
import {answerChartQuestion, numerologyReading, outlookForDays, vedicReading} from './interpretations.mjs?v=reading-tabs';
import {identifyLines} from './palm-photo.mjs';
const results = document.querySelector('#result');
const picker = document.querySelector('#tool');
const forms = [...document.querySelectorAll('form')];
const paragraph = text => element('p', text);
let engine;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function table(headers, rows) {
  const wrap = element('div', '');
  wrap.className = 'table-wrap';
  const t = document.createElement('table');
  const head = t.createTHead().insertRow();
  for (const label of headers) head.append(element('th', label));
  const body = t.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const value of row) tr.append(element('td', value));
  }
  wrap.append(t);
  return wrap;
}

const palm = {
  Heart: {straight:'a measured approach to expressing feelings',curved:'an expressive approach to relationships'},
  Head: {straight:'structured thinking',sloping:'imaginative thinking'},
  Life: {'wide-arc':'openness to new settings','close-arc':'comfort with familiar settings'},
  Fate: {clear:'continuity in responsibilities',faint:'changing interests','not-visible':'several possible paths'},
};
for (const [name, shapes] of Object.entries(palm)) {
  const label = element('label', name + ' line');
  const select = document.createElement('select');
  select.name = name;
  select.add(new Option('Unknown', ''));
  for (const shape of Object.keys(shapes)) select.add(new Option(shape.replaceAll('-', ' '), shape));
  label.append(select);
  document.querySelector('#palm-fields').append(label);
}

const photoInput = document.querySelector('#palm-photo');
const preview = document.querySelector('#palm-preview');
const scan = document.querySelector('#scan-palm');
const palmStatus = document.querySelector('#palm-status');
let previewUrl;
photoInput.addEventListener('change', () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  const file = photoInput.files[0];
  preview.hidden = !file;
  if (file) {
    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;
  } else preview.removeAttribute('src');
  for (const field of document.querySelectorAll('#palm-fields select')) field.value = '';
});
scan.addEventListener('click', async () => {
  const file = photoInput.files[0];
  const model = document.querySelector('#palm-model').value.trim();
  if (!file || !model) {
    palmStatus.textContent = 'Choose a palm photo and enter your installed vision model name.';
    return;
  }
  if (/(?:-cloud|:cloud)$/i.test(model)) {
    palmStatus.textContent = 'Choose a downloaded local vision model.';
    return;
  }
  scan.disabled = true;
  palmStatus.textContent = 'Analyzing the photo in local Ollama…';
  try {
    const allowed = Object.fromEntries(Object.entries(palm).map(([name, shapes])=>[name,Object.keys(shapes)]));
    const labels = await identifyLines(file,model,allowed);
    if (photoInput.files[0] !== file) return;
    for (const field of document.querySelectorAll('#palm-fields select')) field.value = labels[field.name] ?? '';
    palmStatus.textContent = Object.keys(labels).length
      ? 'Review or correct the suggestions, then select Read palm lines.'
      : 'No clear lines identified. Try a better-lit photo or enter the shapes manually.';
  } catch (error) {
    palmStatus.textContent = error.message;
  } finally {
    scan.disabled = false;
  }
});

picker.addEventListener('change', () => {
  for (const form of forms) form.hidden = form.id !== picker.value;
  results.replaceChildren(paragraph('Your results will appear here.'));
});
const today = new Date();
const pad = n => String(n).padStart(2,'0');
document.querySelector('[name=reading]').value =
  today.getFullYear() + '-' + pad(today.getMonth()+1) + '-' + pad(today.getDate());
document.querySelector('[name=year]').value = new Date().getFullYear();

const placeMode = document.querySelector('#place-mode');
const query = document.querySelector('#place-query');
const searchButton = document.querySelector('#search-place');
const matches = document.querySelector('#place-matches');
const matchesLabel = document.querySelector('#place-matches-label');
const placeStatus = document.querySelector('#place-status');
const placeCache = new Map();
let places = [];
let timezoneLookup;

function clearMatches() {
  places = [];
  matches.replaceChildren();
  matchesLabel.hidden = true;
  placeStatus.textContent = '';
}

placeMode.addEventListener('change', () => {
  const manual = placeMode.value === 'coordinates';
  document.querySelector('#place-search').hidden = manual;
  document.querySelector('#place-coordinates').hidden = !manual;
  for (const name of ['lat','lon']) document.querySelector('[name='+name+']').required = manual;
});
query.addEventListener('input', clearMatches);
query.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    searchButton.click();
  }
});

searchButton.addEventListener('click', async () => {
  clearMatches();
  const sought = query.value.trim();
  if (sought.length < 2) {
    placeStatus.textContent = 'Enter a place name. Add the district or country to narrow the results.';
    return;
  }
  searchButton.disabled = true;
  placeStatus.textContent = 'Searching…';
  try {
    let found = placeCache.get(sought.toLowerCase());
    if (!found) {
      const url = new URL('https://photon.komoot.io/api/');
      url.search = new URLSearchParams({q:sought,limit:'8',lang:'en'});
      const response = await fetch(url, {credentials:'omit', signal:AbortSignal.timeout(12000)});
      if (!response.ok) throw new Error('Search unavailable');
      const {features} = await response.json();
      found = features.flatMap(({geometry, properties:p}) => {
        const [lon,lat] = geometry?.coordinates ?? [];
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) >= 90 || Math.abs(lon) > 180) return [];
        const label = [...new Set([p.name,p.city,p.district,p.county,p.state,p.country].filter(Boolean))].join(', ');
        return label ? [{lat,lon,label}] : [];
      });
      if (placeCache.size >= 40) placeCache.clear();
      placeCache.set(sought.toLowerCase(), found);
    }
    if (query.value.trim() !== sought) return;
    places = found;
    if (!places.length) {
      placeStatus.textContent = 'No matches. Try a nearby town or enter coordinates.';
      return;
    }
    matches.add(new Option('Select a result',''));
    places.forEach(({label},index) => matches.add(new Option(label,String(index))));
    matchesLabel.hidden = false;
    placeStatus.textContent = 'Choose the location that matches your birthplace.';
  } catch {
    if (query.value.trim() === sought) placeStatus.textContent = 'Place search is unavailable. Try again or enter coordinates.';
  } finally {
    searchButton.disabled = false;
  }
});

async function location(data) {
  const search = placeMode.value === 'search';
  const place = search ? (matches.value === '' ? undefined : places[Number(matches.value)])
                       : {lat:Number(data.lat),lon:Number(data.lon)};
  if (!place) throw new Error('Search for your birthplace and choose a matching result, or enter coordinates.');
  const offset = data.offset.trim();
  if (offset) return {...place, offset};
  try {
    timezoneLookup ??= import('https://cdn.jsdelivr.net/npm/tz-lookup@6.1.25/+esm')
      .then(module => module.default).catch(error => { timezoneLookup = undefined; throw error; });
    const lookup = await timezoneLookup;
    return {...place, offset, timeZone:lookup(place.lat,place.lon)};
  } catch {
    throw new Error('Could not infer a birth time zone. Enter your offset in Advanced options.');
  }
}

function loadEngine() {
  if (!engine) {
    engine = import('https://cdn.jsdelivr.net/npm/@swisseph/browser@1.5.0/dist/swisseph-browser.js')
      .then(async ({SwissEphemeris}) => {
        const swe = new SwissEphemeris();
        await swe.init();
        return swe;
      }).catch(() => {
        engine = undefined;
        throw new Error('The chart engine could not load. Check your connection and try again.');
      });
  }
  return engine;
}

function readingDetails(lines, heading = 'Why this reading?') {
  const details = document.createElement('details');
  details.append(element('summary',heading), ...lines.map(paragraph));
  return details;
}

function phaseNodes(phases) {
  return phases.flatMap(([label,description])=>{
    if (!Array.isArray(description)) return [element('h4',label),paragraph(description)];
    const list = document.createElement('ul');
    for (const {date,title,text} of description) {
      const item = document.createElement('li');
      item.append(element('strong',date+' · '+title),paragraph(text));
      list.append(item);
    }
    return [element('h4',label),list];
  });
}

function resultTabs(entries) {
  const root = document.createElement('div');
  const bar = document.createElement('div');
  bar.className = 'result-tab-bar';
  bar.setAttribute('role','tablist');
  bar.setAttribute('aria-label','Reading results');
  const tabs = entries.map(([title], index)=>{
    const tab = element('button',title);
    tab.type = 'button';
    tab.id = 'reading-tab-'+index;
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls','reading-panel-'+index);
    bar.append(tab);
    return tab;
  });
  root.append(bar);
  const panels = entries.map(([,content],index)=>{
    const panel = document.createElement('section');
    panel.className = 'result-tab-panel';
    panel.id = 'reading-panel-'+index;
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',tabs[index].id);
    panel.tabIndex = 0;
    panel.append(...content);
    root.append(panel);
    return panel;
  });

  function activate(active, focus = false) {
    tabs.forEach((tab,index)=>{
      tab.setAttribute('aria-selected',String(index===active));
      tab.tabIndex = index===active ? 0 : -1;
      panels[index].hidden = index!==active;
    });
    if (focus) tabs[active].focus();
  }
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>activate(index));
    tab.addEventListener('keydown',event=>{
      const next = {ArrowRight:(index+1)%tabs.length, ArrowLeft:(index+tabs.length-1)%tabs.length, Home:0, End:tabs.length-1}[event.key];
      if (next===undefined) return;
      event.preventDefault();
      activate(next,true);
    });
  });
  activate(0);
  return root;
}

function chatbot(chart, reading, focus) {
  const panel = element('section','');
  panel.className = 'reading';
  const form = document.createElement('form');
  const label = element('label','Ask a question about your reading');
  const input = document.createElement('input');
  input.required = true;
  input.maxLength = 300;
  input.placeholder = 'When might my career situation change?';
  label.append(input);
  const button = element('button','Ask');
  const thread = element('div','');
  thread.setAttribute('aria-live','polite');
  const endpoint = document.querySelector('meta[name=astro-chat-endpoint]').content;
  const mode = element('select','');
  mode.setAttribute('aria-label','Answer mode');
  mode.add(new Option('Private · browser reading','local'));
  if (/^https:\/\/[a-z0-9.-]+\.workers\.dev\/ask$/.test(endpoint)) {
    mode.add(new Option('Groq AI · sends question and derived chart','groq'));
  }
  let previousQuestion = '';
  let topics = focus === 'relationships' ? ['Marriage and relationships'] : focus === 'career' ? ['Career'] : [];
  const context = JSON.stringify({
    positions:chart.positions.map(({name,sign,house,d9,d9House})=>({name,sign,house,d9,d9House})),
    transits:chart.transits, periods:chart.periods.map(p=>({name:p.name,end:utcDate(p.end)})),
    reading,
  });
  form.append(label,mode,button);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const question = input.value.trim();
    if (!question || button.disabled) return;
    button.disabled = true;
    const previous = previousQuestion;
    const exchange = element('article','');
    exchange.append(element('h4',question));
    thread.prepend(exchange);
    if (thread.children.length > 5) thread.lastElementChild.remove();
    const local = answerChartQuestion(chart,question,topics);
    if (local.topics.length) topics = local.topics;
    previousQuestion = mode.value === 'groq' && local.sections[0]?.title !== 'This question needs another source' ? question : '';
    input.value = '';
    try {
      if (mode.value === 'groq' && local.sections[0]?.title !== 'This question needs another source') {
        const status = paragraph('Waiting for Groq…');
        exchange.append(status);
        try {
          const response = await fetch(endpoint,{
            method:'POST', credentials:'omit', redirect:'error', signal:AbortSignal.timeout(22000),
            headers:{'Content-Type':'application/json'}, body:JSON.stringify({question,context,previous}),
          });
          if (!response.ok) throw new Error('Chat unavailable');
          const {answer} = await response.json();
          if (typeof answer !== 'string' || !answer.trim()) throw new Error('No answer');
          status.textContent = answer;
          return;
        } catch {
          status.textContent = 'Groq is unavailable. Showing the browser reading.';
        }
      }
      for (const {title,lines,phases,details} of local.sections) {
        exchange.append(element('h5',title), ...(lines || []).map(paragraph));
        if (phases) exchange.append(...phaseNodes(phases), readingDetails(details));
      }
    } finally {
      button.disabled = false;
    }
  });
  panel.append(element('h3','Astro chatbot'),
    paragraph('Ask about career, marriage, money, family, education, or timing. Groq mode, when enabled, sends your question and derived chart to Groq. Leave personal identifiers out of questions.'),
    form,thread);
  return panel;
}

async function run(form, data) {
  if (form.id === 'numbers') {
    const readings = numerologyReading(numerology(data.birth,data.year));
    return [...readings.flatMap(([label,number,theme,description])=>[
      element('h3', label+' '+number+' · '+theme), paragraph(description),
    ]), paragraph('These meanings come from numerology tradition and can be used as reflection prompts.')];
  }
  if (form.id === 'palm') {
    const selected = Object.entries(data).filter(([,shape]) => shape);
    if (!selected.length) throw new Error('Choose at least one line.');
    return [
      ...selected.map(([name, shape]) => paragraph(name + ' line: traditionally associated with ' + palm[name][shape] + '.')),
      paragraph('Palmistry cannot reliably predict future events. The life line does not indicate lifespan.'),
    ];
  }

  const selected = await location(data);
  const chart = calculate(await loadEngine(), {...data, ...selected});
  const reading = vedicReading(chart, data.focus);
  const forecast = element('section','');
  forecast.className = 'reading';
  const titles = {overview:'Your current outlook',career:'Career and job search outlook',relationships:'Relationships outlook'};
  forecast.append(element('h2',titles[data.focus] || titles.overview), ...phaseNodes(reading.phases),
    paragraph('Use these dates as points to check in. Astrology cannot tell you when a particular outcome will happen.'),
    readingDetails(reading.details));
  const nodes = [
    paragraph([selected.label, selected.timeZone || ('UTC' + selected.offset)].filter(Boolean).join(' · ')),
    paragraph('Lahiri sidereal zodiac · whole-sign houses · mean lunar nodes'),
    paragraph('Moon nakshatra: ' + chart.star + ', pada ' + chart.pada),
    table(['Point', 'D1 sign', '°', 'House', 'D9 sign', 'D9 house'], chart.positions.map(
      p => [p.name,p.sign,(p.angle % 30).toFixed(3),p.house,p.d9,p.d9House])),
    element('h3', 'Vimshottari dasha'),
  ];
  if (chart.periods.length) {
    nodes.push(table(['Level','Lord','End (UTC)'], chart.periods.map(
      (p,i) => [['Mahadasha','Antardasha','Pratyantardasha'][i],p.name,utcDate(p.end)])));
  } else nodes.push(paragraph('The reading date precedes birth.'));
  nodes.push(
    element('h3', 'Slow-planet transits'),
    table(['Planet','Sign','From ascendant','From Moon'], chart.transits.map(p => [p.name,p.sign,p.house,p.moonHouse])),

  );

  if (data.focus === 'career' || data.focus === 'relationships') {
    const houses = data.focus === 'career' ? [6,10,11] : [5,7,8];
    nodes.push(element('h3','Houses used for this focus'),
      table(['House','Natal planets','Current transits'], houses.map(house=>[
        house,
        chart.positions.filter(p=>p.house===house && p.name!=='Ascendant').map(p=>p.name).join(', ') || '—',
        chart.transits.filter(p=>p.house===house).map(p=>p.name).join(', ') || '—',
      ])));
  }
  const start = Date.parse(data.reading+'T00:00:00Z');
  const week = outlookForDays(reading,start,7);
  const month = outlookForDays(reading,start,30);
  return [resultTabs([
    ['Outlook',[forecast]],
    ['Weekly',[element('h2','Weekly outlook'),paragraph(week.dates),...phaseNodes(week.phases)]],
    ['Monthly',[element('h2','Monthly outlook'),paragraph(month.dates),...phaseNodes(month.phases)]],
    ['Chart details',nodes],
    ['Astro chatbot',[chatbot(chart,reading,data.focus)]],
  ])];
}

for (const form of forms) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type=submit], button:not([type])');
    button.disabled = true;
    results.replaceChildren(paragraph('Calculating…'));
    try {
      const output = await run(form, Object.fromEntries(new FormData(form)));
      if (picker.value === form.id) results.replaceChildren(...output);
    } catch (error) {
      const notice = paragraph(error.message);
      notice.className = 'error';
      if (picker.value === form.id) results.replaceChildren(notice);
    } finally {
      button.disabled = false;
    }
  });
}
