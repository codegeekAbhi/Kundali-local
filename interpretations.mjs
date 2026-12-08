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

const calendarDate = new Intl.DateTimeFormat('en-US', {
  month:'long', day:'numeric', year:'numeric', timeZone:'UTC',
});
const describeDate = date => calendarDate.format(date);

const periodThemes = {
  Venus:'relationships, cooperation, and what you value',
  Jupiter:'learning, advice, and finding new opportunities',
  Saturn:'patience, responsibilities, and progress through steady effort',
  Mercury:'communication, planning, and weighing options',
  Sun:'visibility and taking responsibility',
  Moon:'emotional needs, home, and daily stability',
  Mars:'initiative and how you handle friction',
  Rahu:'exploring unfamiliar options and checking what is practical',
  Ketu:'simplifying commitments and letting go of distractions',
};

function timingWindows(chart, topic) {
  const relevant = house => !topic || topic.houses.includes(house);
  const current = chart.periods.at(-1)?.name;
  return chart.changes.flatMap(change => {
    const date = 'Around '+describeDate(change.date);
    if (change.sequence) {
      const next = change.sequence.split(' / ').at(-1);
      const emphasis = periodThemes[next];
      if (!emphasis) return [];
      let example = 'Use this as a point to review your plans and adjust what you can control.';
      if (next === 'Saturn') {
        example = topic?.main === 7
          ? 'A connection may require clearer expectations and more consistent effort. Let actions over time guide decisions about commitment.'
          : 'For a job search or project, that can look like more follow-up, extra interview rounds, or a slower decision. Keep other options moving while you wait.';
      }
      return [{date, instant:change.date, title:'A change of pace', text:
        'The shorter phase shifts '+(current ? 'from '+periodThemes[current]+' ' : '')+'toward '+emphasis+'. '+example}];
    }
    if (!relevant(change.house)) return [];
    if (change.name === 'Jupiter' && change.house === 10) {
      return [{date,instant:change.date,title:'A more promising career window',text:
        'The emphasis moves toward getting noticed for your work. In a job search, that could mean an earlier referral becomes an interview or you get a chance to show what you can do. Follow up with people you’ve already spoken to and prepare examples of your results.'}];
    }
    if (change.name === 'Saturn' && change.house === 7) {
      return [{date,instant:change.date,title:'Partnerships need clearer expectations',text:
        'Dating or an existing relationship may feel more serious. If there’s mutual interest, this is a good time to talk about what each person wants and whether you can make consistent time for each other.'}];
    }
    const [area, challenge, response] = themes[change.house-1];
    const practical = topic?.options[change.house] ||
      response[0].toUpperCase()+response.slice(1)+'.';
    return [{date,instant:change.date,title:change.name === 'Jupiter' ? 'More room for '+area : 'More attention needed around '+area,
      text:change.name === 'Jupiter'
        ? 'This is a period to be proactive about '+area+'. '+practical
        : 'You may have to work through '+challenge+'. '+practical}];
  });
}

function phases(chart, topic) {
  const jupiter = chart.transits.find(p=>p.name==='Jupiter');
  const saturn = chart.transits.find(p=>p.name==='Saturn');
  const relevant = house => !topic || topic.houses.includes(house);
  const [, challenge, response] = themes[saturn.house-1];
  const [support,,supportAction] = themes[jupiter.house-1];
  const career = topic?.main === 10;
  const dating = topic?.main === 7;
  const venusPeriod = dating && chart.periods.some(period=>period.name==='Venus');
  const action = dating && !topic.options[jupiter.house]
    ? 'Create regular chances to meet people through friends or shared interests, and make your intentions clear.'
    : topic?.options[jupiter.house] || topic?.options[saturn.house] || topic?.action;
  const active = chart.periods.at(-1)?.name;
  const activeTheme = periodThemes[active];
  const currentPeriod = activeTheme ? ' The shorter phase emphasizes '+activeTheme+'.' : '';
  const windows = timingWindows(chart,topic);

  return [
    ['Current phase', (relevant(saturn.house)
      ? 'You may be dealing with '+challenge+'. Progress may feel slow while you work through those demands.'
      : venusPeriod
        ? 'Relationships are worth making room for in this phase. Meeting someone still depends on opportunities and mutual interest.'
        : 'This reading doesn’t point to a clear source of pressure for this part of your life right now.') + currentPeriod],
    ['What to expect', relevant(jupiter.house)
      ? career && jupiter.house === 11
        ? 'The most promising route is through people who already know your work. Referrals and revived conversations may lead to interviews.'
        : 'This phase favors '+support+'. Put your effort into situations where you can take a concrete step.'
      : dating && relevant(saturn.house)
        ? 'Expect progress to depend on steady effort and clear expectations. Give a new connection time to develop.'
        : 'Expect progress to depend on the steps you take and the opportunities available. This reading shows no clear near-term boost for this topic.'],
    ['What may help', action || 'Start with one small step. First, '+response+'. If you have room for another step, '+supportAction+'.'],
    ['When to watch', windows.length ? windows : 'This reading shows no clear turning point for this topic in the next six months.'],
  ];
}

export function outlookForDays(reading, start, days) {
  const end = start + days * 86400000;
  const entries = Object.fromEntries(reading.phases);
  const windows = Array.isArray(entries['When to watch']) ? entries['When to watch'] : [];
  const changes = windows.filter(item=>item.instant >= start && item.instant < end);
  const monthly = days > 7;
  return {
    dates:describeDate(start)+' – '+describeDate(end-86400000),
    phases:[
      [monthly ? 'What to expect this month' : 'What to expect this week', entries['What to expect']],
      [monthly ? 'A priority for the month' : 'One step for this week', entries['What may help']],
      ['Changes to watch', changes.length ? changes :
        'The current reading continues through this period. It shows no new timing change for this focus within these dates.'],
    ],
  };
}

function chartEvidence(chart) {
  const dasha = chart.periods.map(period=>period.name).join(' / ');
  return [
    ...chart.transits.filter(p=>p.name==='Jupiter'||p.name==='Saturn').map(p=>p.name+' in '+p.sign+', house '+p.house+'.'),
    ...(dasha ? ['Current Vimshottari period: '+dasha+'.'] : []),
    ...chart.changes.map(change=>utcDate(change.date)+' UTC — '+(change.name
      ? change.name+' enters '+change.sign+' (house '+change.house+').' : 'Vimshottari changes to '+change.sequence+'.')),
  ];
}

export function vedicReading(chart, focus) {
  const topic = questionTopics.find(item=>item.main===({career:10,relationships:7})[focus]);
  return {phases:phases(chart,topic), details:chartEvidence(chart)};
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
    return {topics:[],sections:[{title:'General timing',...vedicReading(chart,'overview')}]};
  }
  return {
    topics:selected.map(topic=>topic.name),
    sections:selected.map(topic=>({
      title:topic.name,
      phases:phases(chart,topic),
      details:['This question uses houses '+topic.houses.join(', ')+'.', ...chartEvidence(chart)],
    })),
  };
}
