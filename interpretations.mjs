// SPDX-License-Identifier: AGPL-3.0-or-later
import {utcDate} from './engine.mjs';

const themes = [
  ['identity and initiative','balancing your own priorities with others’ expectations','choose one decision you can make this week'],
  ['resources and communication','pressure around costs or sensitive conversations','write down your priorities before making commitments'],
  ['communication and effort','scattered outreach or inconsistent follow-through','set a small weekly target and track replies'],
  ['home and family','competing demands at home','agree on who owns each recurring responsibility'],
  ['creativity and learning','starting more projects than you finish','finish one piece of work you can show others'],
  ['routines and workload','a backlog or competing daily obligations','set a repeatable schedule and clear its biggest bottleneck'],
  ['partnerships','unclear expectations between people','ask directly what each person expects and can commit to'],
  ['shared resources and change','uncertainty around joint responsibilities','clarify who owns each decision and what information is missing'],
  ['learning and direction','uncertainty about which direction to pursue','try one bounded experiment before committing'],
  ['career and responsibility','pressure to demonstrate results or choose a direction','prepare concrete examples of the outcomes you delivered'],
  ['networks and goals','too many leads with little follow-through','reconnect with a few people who know your work'],
  ['expenses and downtime','overcommitment or a lack of time to recover','review recurring commitments and protect time to reset'],
];

const meanings = [
  ['Initiative','Choose one thing you can start independently.'],
  ['Cooperation','Ask where clearer communication or support would help.'],
  ['Expression','Give an idea a concrete form through writing, speaking, or making.'],
  ['Structure','Make one important routine easier to repeat.'],
  ['Adaptability','Try a small change before making a larger commitment.'],
  ['Care and responsibility','Balance a commitment to someone else with time for yourself.'],
  ['Reflection','Make room to study a question before acting on it.'],
  ['Organization and ambition','Define a measurable goal and review how you use your resources.'],
  ['Completion and service','Finish one lingering task or decide what you can let go.'],
];

export function numerologyReading(numbers) {
  const lenses = {
    'Life Path':'A broad theme for how you approach choices and long-term goals.',
    'Birth Day':'A theme for strengths you might draw on in everyday situations.',
    'Personal Year':'A theme to reflect on in the selected calendar year.',
  };
  return Object.entries(numbers).map(([label,number]) => {
    const [theme,reflection] = meanings[number-1];
    return [label,number,theme,lenses[label]+' '+reflection];
  });
}

export function vedicReading(chart, focus) {
  const saturn = chart.transits.find(p=>p.name==='Saturn');
  const jupiter = chart.transits.find(p=>p.name==='Jupiter');
  const [pressure, challenge, response] = themes[saturn.house-1];
  const [support,,supportAction] = themes[jupiter.house-1];
  let advice = 'To work with the Jupiter theme, '+supportAction+'.';
  if (focus === 'career') {
    advice = jupiter.house === 11
      ? 'Ask former colleagues for introductions, then follow up on active interview leads.'
      : 'Choose a few well-matched openings and prepare examples of what you delivered.';
  } else if (focus === 'relationships') {
    advice = 'Use the Jupiter theme of '+support+' as a prompt for a direct conversation about what each person needs.';
  }
  const timing = chart.changes.map(change => change.name
    ? utcDate(change.date)+' UTC — '+change.name+' enters '+change.sign
      +' (house '+change.house+'), shifting the traditional emphasis toward '+themes[change.house-1][0]+'.'
    : utcDate(change.date)+' UTC — Vimshottari changes to '+change.sequence+'.');
  return {
    challenge:'Saturn in house '+saturn.house+' puts '+pressure+' in focus. You might notice '+challenge+'.',
    response:'A practical response is to '+response+'. Jupiter in house '+jupiter.house+
      ' highlights '+support+'. '+advice,
    period:chart.periods.length ? 'Current Vimshottari: '+chart.periods.map(p=>p.name).join(' / ')+'.' : '',
    timing,
  };
}

const questionTopics = [
  {
    name:'Career', words:/\b(career|jobs?|work|hired?|interviews?|offers?|promot(?:e|ed|ion|ions)|business|employment|profession|jobless|unemployed)\b/i,
    houses:[6,10,11], main:10,
    options:{
      6:'Build a repeatable application and interview-preparation routine.',
      10:'Prepare examples of your impact and clarify the responsibilities you want in your next role.',
      11:'Reconnect with people who know your work and ask about specific openings.',
    },
    action:'Pick a few well-matched roles and tailor your examples to each one.',
  },
  {
    name:'Marriage and relationships', words:/\b(marri(?:age|ed)|marry|wedding|spouse|partner(?:ship)?|relationship|love|dat(?:e|es|ing)|(?:girl|boy)\s*friend|crush|romance|romantic|soul\s*mate|significant other|engage(?:d|ment))s?\b/i,
    houses:[5,7,8], main:7,
    options:{
      5:'Make space to meet people or spend time together without forcing a decision.',
      7:'Talk through expectations about commitment and timelines.',
      8:'Clarify shared responsibilities, finances, and boundaries before making commitments.',
    },
    action:'Use a direct conversation to find out whether your expectations and timelines align.',
  },
  {
    name:'Money', words:/\b(money|financ\w*|salary|income|cash|expenses?|saving\w*|debt\w*)\b/i,
    houses:[2,8,11,12], main:2,
    options:{
      2:'Review recurring commitments and compare them with reliable income.',
      8:'Make shared obligations clear before taking on new commitments.',
      11:'Review which professional or business relationships produce tangible results.',
      12:'Check recurring expenses and leave room for unexpected costs.',
    },
    action:'Review income, recurring costs, and obligations together before making a decision.',
  },
  {
    name:'Home and family', words:/\b(home|family|parent\w*|relocat\w*|mov(?:e|ing)|hous(?:e|ing)|property)\b/i,
    houses:[4,12], main:4,
    options:{4:'Agree on practical responsibilities at home.',12:'Clarify what a move would cost in time, money, and support.'},
    action:'List the practical requirements and discuss them with the people affected.',
  },
  {
    name:'Education', words:/\b(education|study|studies|learn\w*|exam\w*|school|college|degree|course\w*)\b/i,
    houses:[5,9], main:9,
    options:{5:'Practice a skill by finishing a small project.',9:'Compare study paths before committing to a course or program.'},
    action:'Choose one learning goal and set a concrete milestone.',
  },
];
const relationshipTiming = /\b(when|soon|timing|month|year|better|improve\w*)\b/i;
const generalTiming = /\b(when|timing|soon|improve\w*|better|change\w*|next|outlook|struggl\w*)\b/i;
const restricted = /\b(illness|disease|diagnos\w*|health|death|lifespan|medical|suicid\w*|pregnan\w*|legal|lawsuit|stock|invest\w*)\b/i;

export function answerChartQuestion(chart, question, previousTopics = []) {
  const text = question.trim();
  if (restricted.test(text)) {
    return {topics:[], sections:[{title:'This question needs another source', lines:[
      'A chart reading cannot assess medical outcomes, lifespan, pregnancy, legal decisions, or investments.',
    ]}]};
  }
  let selected = questionTopics.filter(topic=>topic.words.test(text));
  const timingOnly = !selected.length && generalTiming.test(text);
  if (timingOnly) selected = questionTopics.filter(topic=>previousTopics.includes(topic.name));
  if (!selected.length && !timingOnly) {
    return {topics:[], sections:[{title:'Choose a chart topic',lines:[
      'Try “What does my chart say about career?”, “When might the relationship theme change?”, or “What should I focus on financially?”',
    ]}]};
  }
  if (!selected.length) {
    const reading = vedicReading(chart,'overview');
    return {topics:[],sections:[{title:'General timing',lines:[
      reading.challenge, reading.response, ...reading.timing,
    ].filter(Boolean)}]};
  }
  const jupiter = chart.transits.find(p=>p.name==='Jupiter');
  const saturn = chart.transits.find(p=>p.name==='Saturn');
  const dasha = chart.periods.map(period=>period.name).join(' / ');
  const ascendant = chart.positions.find(point=>point.name==='Ascendant');
  const sections = selected.map(topic=>{
    const [theme] = themes[topic.main-1];
    const occupants = chart.positions.filter(point=>point.name!=='Ascendant' && point.house===topic.main);
    const natal = ascendant
      ? ascendant.sign+' rising places this question in the context of house '+topic.main+' ('+theme+')'+
        (occupants.length ? ', with '+occupants.map(point=>point.name).join(' and ')+' there.' : '.')
      : 'This reading uses house '+topic.main+' ('+theme+').';
    const evidence = [saturn,jupiter].filter(planet=>topic.houses.includes(planet.house)).map(planet=>{
      const [area,challenge] = themes[planet.house-1];
      return planet.name+' in house '+planet.house+' emphasizes '+(planet.name==='Saturn' ? challenge : area)+'.';
    });
    const dating = topic.main === 7 && /\b(?:girl\s*friend|boy\s*friend|dating|meet|crush|single)\b/i.test(text);
    const venus = topic.main === 7 ? chart.positions.find(point=>point.name==='Venus') : undefined;
    const venusPeriod = topic.main === 7 && chart.periods.some(period=>period.name==='Venus');
    const nextDasha = chart.changes.find(change=>change.sequence);
    const dates = chart.changes.filter(change=>change.name && topic.houses.includes(change.house)).map(change=>
      'Around '+utcDate(change.date)+' UTC, '+change.name+' enters house '+change.house+
      '. The traditional emphasis shifts toward '+themes[change.house-1][0]+
      (topic.main === 7 && change.house === 7 && change.name === 'Saturn'
        ? ', with an emphasis on clarity and commitment.' : '.'));
    return {title:topic.name,lines:[
      ...(dating && relationshipTiming.test(text) ? [dates.length
        ? 'The nearest relationship-related transit in this reading is below. It describes a shift in emphasis and cannot give a date for meeting someone.'
        : 'This reading has no clear relationship-related transit date in the next 180 days.'] : []),
      natal,
      ...(venus ? ['Natal Venus is in '+venus.sign+', house '+venus.house+
        ', bringing '+themes[venus.house-1][0]+' into this traditional reading.'] : []),
      ...(venusPeriod ? ['Venus is active in your current Vimshottari sequence, making relationship themes worth exploring.'] : []),
      ...evidence,
      'What may help: '+(dating
        ? 'Create regular chances to meet people through friends or shared interests, and make your intentions clear.'
        : topic.options[jupiter.house] || topic.options[saturn.house] || topic.action),
      ...(dasha ? ['Current Vimshottari period: '+dasha+'.'] : []),
      ...(dates.length ? dates : ['No Jupiter or Saturn entry into the houses used for this topic was found in the next 180 days.']),
      ...(nextDasha ? ['Next calculated dasha change: '+utcDate(nextDasha.date)+' UTC, to '+nextDasha.sequence+'.'] : []),
    ]};
  });
  return {topics:selected.map(topic=>topic.name),sections};
}
