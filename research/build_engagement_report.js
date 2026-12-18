// Builds the Atomarium engagement research note (.docx).
const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType,
  ShadingType, AlignmentType, LevelFormat, BorderStyle, ExternalHyperlink,
  Footer, PageNumber,
} = require('docx');

const FONT = 'Arial';
const INK = '1F2937';
const ACCENT = '1F3A5F';
const MUTED = '6B7280';
const HEAD_FILL = 'E6ECF5';
const CONTENT_W = 9026; // A4 with 1in margins

const t = (text, o = {}) => new TextRun({ text, font: FONT, color: INK, ...o });
const b = (text, o = {}) => t(text, { bold: true, ...o });

function para(runs, o = {}) {
  if (typeof runs === 'string') runs = [t(runs)];
  return new Paragraph({ children: runs, spacing: { after: 120, line: 276 }, ...o });
}
function bullet(runs, level = 0) {
  if (typeof runs === 'string') runs = [t(runs)];
  return new Paragraph({ children: runs, numbering: { reference: 'bullets', level }, spacing: { after: 60, line: 276 } });
}
function h1(text) {
  return new Paragraph({ children: [new TextRun({ text, font: FONT, bold: true, size: 28, color: ACCENT })], heading: 'Heading1' });
}
function h2(text) {
  return new Paragraph({ children: [new TextRun({ text, font: FONT, bold: true, size: 23, color: ACCENT })], heading: 'Heading2' });
}

const border = { style: BorderStyle.SINGLE, size: 4, color: 'C9D2E0' };
const borders = { top: border, bottom: border, left: border, right: border };

function cell(content, width, o = {}) {
  const runs = Array.isArray(content) ? content : [t(String(content), { size: o.size || 19, bold: o.bold })];
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 70, bottom: 70, left: 100, right: 100 },
    children: [new Paragraph({ children: runs, alignment: o.align || AlignmentType.LEFT, spacing: { after: 0, line: 252 } })],
  });
}

function table(widths, header, rows, aligns = []) {
  return new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: header.map((h, i) => cell(h, widths[i], { bold: true, fill: HEAD_FILL, align: aligns[i] })) }),
      ...rows.map(r => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], { align: aligns[i] })) })),
    ],
  });
}
const s = (text, o = {}) => t(text, { size: 19, ...o });   // small run for table cells
const sb = (text) => s(text, { bold: true });

// ---------- content ----------
const children = [];

children.push(new Paragraph({ children: [new TextRun({ text: 'Atomarium: how to get more engagement', font: FONT, bold: true, size: 40, color: ACCENT })], spacing: { after: 80 } }));
children.push(para([t('Research note, 18 December 2026. Based on Metricool data for Ep. 01 to 03 and current platform guidance.', { color: MUTED, size: 20 })], {
  border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: ACCENT, space: 6 } }, spacing: { after: 240 },
}));

children.push(h1('Bottom line'));
children.push(para([
  t('Most people who see an Atomarium episode leave within the first 10 to 20 seconds of a video that runs 63 to 78 seconds. All three platforms rank short videos first on how much of them people watch, so '),
  b('keeping people watching is the biggest lever'),
  t(', well ahead of hashtags or posting time.'),
]));
children.push(para([
  t('The highest-impact changes are in the video itself: '),
  b('a 2-second outro instead of 9 seconds'), t(', '),
  b('a short, surprising "Your..." hook'), t(', '),
  b('an ending that loops back to the first line'), t(', and a test of '),
  b('tighter 40 to 50 second episodes'),
  t('. After that, the post can work harder: at most 5 hashtags, one question people want to answer in the comments, and episodes linked into a series so one view leads to the next.'),
]));

children.push(h1('What the numbers say so far'));
children.push(para('Metricool numbers for the first three episodes, as of 18 December. Ep. 04 and 05 have not been posted yet.'));
children.push(table(
  [1500, 900, 950, 1150, 1150, 900, 1100, 1376],
  ['Episode', 'Length', 'IG views', 'IG avg watch', 'IG skipped in first 3 s', 'IG shares', 'TikTok views', 'TikTok avg watch'],
  [
    [[s('01 Barium')], [s('63.5 s')], [s('186')], [s('10.8 s')], [s('55.8%')], [s('1')], [s('0 *')], [s('-')]],
    [[sb('02 Gold')], [s('72.3 s')], [sb('319')], [sb('20.2 s')], [sb('38.8%')], [sb('3')], [s('181')], [s('7 s')]],
    [[s('03 Carbon')], [s('71.8 s')], [s('195')], [s('15.1 s')], [s('43.5%')], [s('1')], [s('63')], [s('9 s')]],
  ],
  [AlignmentType.LEFT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT, AlignmentType.RIGHT],
));
children.push(para([t('* TikTok reports no views for Ep. 01, so it is worth opening that post in the app to check it went out properly. YouTube numbers are not coming through Metricool yet; check "Viewed vs. swiped away" in YouTube Studio.', { size: 18, color: MUTED })], { spacing: { before: 80, after: 160 } }));

children.push(bullet([b('People who stay, stay a while. '), t('Instagram viewers watched about 11 to 20 seconds on average, against 8.5 seconds for the average Reel in Metricool\'s 2026 study. So the content does hold people once they are in.')]));
children.push(bullet([b('But they rarely see the end. '), t('That is only 17 to 28% of each video on Instagram and about 10 to 13% on TikTok, where almost nobody watched to the end. Most viewers never reach the payoff or the "Next" card. Episodes are also getting longer: Ep. 04 is 77.7 s and Ep. 05 is 75.2 s.')]));
children.push(bullet([b('The hook decides a lot. '), t('Gold did best on every Instagram number: most views, longest watch, fewest early skips, most shares. Its first line is the shortest and most surprising: "Your gold is older than Earth." Barium opened with a softer fact about fireworks and did worst. Three videos is a tiny sample, but it matches what the platforms say.')]));

children.push(h1('What the platforms reward right now'));
children.push(bullet([b('Instagram: '), t('Adam Mosseri names watch time, likes per reach and sends (DM shares) per reach as the top signals. Sends matter most for reaching people who don\'t follow you. Since December 2025, a Reel can only have 5 hashtags.')]));
children.push(bullet([b('TikTok: '), t('watch time and completion come first, then shares and saves, then likes. TikTok search also reads the spoken words, the text on screen and the caption. Metricool\'s 2026 study found that comments and questions count for more than likes.')]));
children.push(bullet([b('YouTube Shorts: '), t('the first test is "viewed vs. swiped away", then average view duration. In Metricool\'s data, Shorts with hashtags got about 10% fewer views.')]));

children.push(h1('Changes to the video'));
children.push(para('In order of expected impact. Most are script or template changes, not new production work.'));
const recW = [450, 2900, 4076, 1600];
children.push(table(recW, ['#', 'Change', 'Why', 'Effort'], [
  [[s('1')], [sb('Shorten the outro from about 9 s to 2 s. '), s('Show "Next: hydrogen" as a small label over the last shot while the last line plays, and drop the separate follow card.')],
    [s('In Ep. 05 the end card runs from 66 s to 75 s. Everyone who leaves during it counts as not finishing the video, which is the signal TikTok and Shorts weigh most.')], [s('Small change to the end card template')]],
  [[s('2')], [sb('A 4 to 8 word hook that starts with "Your" and says something surprising. '), s('Write three options per episode and pick the most surprising one. Keep showing it on the first frame, as now.')],
    [s('Gold and iron already do this. Gold had the fewest early skips and the longest watch time of the three. The first 3 seconds decide the swipe on all three platforms.')], [s('Script only')]],
  [[s('3')], [sb('Make the ending loop. '), s('The last line hands back to the first ("...and that is why your blood is red."), and the last shot matches the opening shot, so the replay feels like one video.')],
    [s('All three apps replay a video automatically if the viewer does not swipe. A clean loop turns that replay into extra watch time.')], [s('Script plus last scene')]],
  [[s('4')], [sb('Test 40 to 50 second episodes. '), s('Keep one story and one payoff; cut the third and fourth supporting facts.')],
    [s('Viewers leave at 10 to 20 s, so the same watch time becomes a much bigger share of a shorter video. This is a test, not a rule: data from Buffer and Socialinsider shows longer TikToks can win more views when people keep watching.')], [s('Script only')]],
  [[s('5')], [sb('A turn every 8 to 10 seconds. '), s('A short line that reopens the question, like "But iron is a dead end."')],
    [s('The iron script already does this well. Making it a rule for every episode stops the mid-video drop.')], [s('Script only')]],
  [[s('6')], [sb('Say and show the search phrase in the first 3 s. '), s('Use the element name plus the question people actually type, like "where does iron come from".')],
    [s('TikTok search reads the spoken words and the text on screen, so the episode can keep getting found long after posting day.')], [s('Script only')]],
], [AlignmentType.CENTER]));

children.push(h1('Changes to the post'));
children.push(table(recW, ['#', 'Change', 'Why', 'Effort'], [
  [[s('7')], [sb('At most 5 specific hashtags. '), s('For iron, for example: #iron #supernova #astrophysics #periodictable #sciencefacts. On YouTube, use 0 to 2.')],
    [s('Instagram now caps Reels at 5 hashtags, and the current captions have 10. Specific tags beat broad ones like #science, and on Shorts, hashtags went with fewer views.')], [s('Caption template')]],
  [[s('8')], [sb('Open the caption with the question people search. '), s('For example: "Where does the iron in your blood come from?" Then 2 or 3 short lines.')],
    [s('The first line is what shows under the video, and TikTok search reads the caption.')], [s('Caption template')]],
  [[s('9')], [sb('Ask one question people want to answer. '), s('For example: "Which element should we do next?" Put it in the caption and as the first comment, which Metricool can post automatically. Reply to the comments people leave; on TikTok you can reply with a short video.')],
    [s('Comments count for more than likes on TikTok, and the answers give you a list of episodes viewers actually want.')], [s('Caption template, plus a few minutes a day')]],
  [[s('10')], [sb('One natural reason to send it. '), s('For example: "Send this to someone who gives blood." Once, at the end or in the caption.')],
    [s('Sends are Instagram\'s strongest signal for reaching people who don\'t follow you yet.')], [s('Caption template')]],
  [[s('11')], [sb('Turn on the AI-generated label on TikTok. '), s('Metricool has a setting for it.')],
    [s('The narration is an AI voice. TikTok requires a label on realistic AI audio and may remove unlabeled AI content, and it says the label does not affect how widely a video is shown. YouTube\'s rules are aimed at realistic content and say animation does not need a label.')], [s('One setting')]],
], [AlignmentType.CENTER]));

children.push(h1('Features to switch on'));
children.push(para('These turn one view into a run of episodes. Most of them have to be done by hand in each app, because Metricool can\'t set them; it takes about 5 minutes a week.'));
children.push(table(recW, ['#', 'Feature', 'What it does', 'Effort'], [
  [[s('12')], [sb('Instagram "Link a reel"')], [s('Adds a "Watch part 2" style button that takes viewers straight to the next episode. Older Reels can be linked too.')], [s('In the app, per episode')]],
  [[s('13')], [sb('YouTube "Related video"')], [s('Puts a tappable link to another video under the Short. Link each episode to the next one.')], [s('In YouTube Studio, per Short')]],
  [[s('14')], [sb('Instagram carousels, 1 or 2 a week')], [s('Carousels get the most engagement per person reached on Instagram (Buffer: 6.9% against 3.3% for Reels), while Reels bring the reach. Episode stills already make good slides, and the oxygen sample is ready. Keep them to Instagram: on TikTok, videos got 5 times the views of carousels.')], [s('Can run with the daily task')]],
  [[s('15')], [sb('Instagram Trial Reels')], [s('Shows a Reel to non-followers only, so two hook versions of the same episode can be compared. Metricool can post them. The account needs a minimum number of followers first, and sources differ on how many (200 to 1,000).')], [s('Once the account qualifies')]],
  [[s('16')], [sb('TikTok playlists')], [s('Groups the series on the profile. Only available from about 10,000 followers, so this is for later.')], [s('Later')]],
], [AlignmentType.CENTER]));

children.push(h1('Not worth changing yet'));
children.push(bullet([b('Posting time. '), t('Metricool\'s best-time map for this account puts 10:00 Warsaw first and 17:00 to 18:00 among the next best slots, so 17:45 is fine. The account is too new for this to be reliable, and retention matters far more.')]));
children.push(bullet([b('Covers. '), t('The current covers already fit the 3:4 crop Instagram uses on the profile grid.')]));
children.push(bullet([b('Daily posting. '), t('Keep it. One thing to watch: Metricool found each Short does best when a channel posts 2 to 4 a week. If YouTube stalls while Instagram and TikTok grow, try fewer Shorts there.')]));

children.push(h1('Impact'));
children.push(para('Changes 1 to 6 go after the signal all three platforms rank on first, so they should move reach the most, and they cost nothing extra to produce. Changes 7 to 11 raise comments and shares from the people already watching. The features in 12 to 16 turn a single view into several, which is how a daily series builds followers.'));
children.push(para([b('Targets for the next two weeks: '), t('on Instagram, fewer than 40% of viewers skipping in the first 3 seconds and an average watch of at least half the video; on TikTok, an average watch above 15 seconds; on YouTube, more viewers watching than swiping away.')]));

children.push(h1('Two-week test plan'));
children.push(bullet([b('Week 1 (Ep. 06 to 12): '), t('apply the cheap changes first: 1, 2, 3, 6, 7, 8, 9, 10 and 11. Keep the current length so the effect is clear.')]));
children.push(bullet([b('Week 2 (Ep. 13 to 19): '), t('add 4 and 5, with episodes at 40 to 50 seconds.')]));
children.push(bullet([b('Each week, compare in Metricool: '), t('Instagram average watch time, early skip rate and shares; TikTok average watch time and full-watch rate. Check YouTube "Viewed vs. swiped away" in YouTube Studio. Keep what wins.')]));

children.push(new Paragraph({ pageBreakBefore: true, heading: 'Heading1', children: [new TextRun({ text: 'Sources', font: FONT, bold: true, size: 28, color: ACCENT })] }));
const sources = [
  ['Hootsuite, Instagram algorithm (Mosseri\'s top signals)', 'https://blog.hootsuite.com/instagram-algorithm/'],
  ['Sprout Social, Instagram algorithm 2026 (sends per reach)', 'https://sproutsocial.com/insights/Instagram-algorithm/'],
  ['Social Media Today, Instagram limits hashtags to 5', 'https://www.socialmediatoday.com/news/instagram-implements-new-limits-on-hashtag-use/'],
  ['Metricool, Instagram Reels guide 2026 (8.5 s average watch time)', 'https://metricool.com/instagram-reels-guide/'],
  ['TechCrunch, Instagram lets creators link Reels in a series', 'https://techcrunch.com/2025/08/21/instagram-now-lets-creators-link-multiple-reels-in-a-series/'],
  ['Instagram for Creators, Trial reels', 'https://creators.instagram.com/blog/instagram-trial-reels'],
  ['Buffer, Best content format on social platforms 2026', 'https://buffer.com/resources/data-best-content-format-social-media/'],
  ['Inman, Latest data on social media engagement (carousels vs Reels)', 'https://www.inman.com/2026/07/06/latest-data-reveals-social-media-engagement/'],
  ['Hootsuite, How the TikTok algorithm works in 2026', 'https://blog.hootsuite.com/tiktok-algorithm/'],
  ['Hootsuite, TikTok SEO (spoken keywords)', 'https://blog.hootsuite.com/tiktok-seo/'],
  ['Metricool, TikTok trends 2026', 'https://metricool.com/tiktok-trends-going-viral/'],
  ['Socialinsider, TikTok video length 2026 data', 'https://socialinsider.io/blog/how-long-are-tiktok-videos/amp'],
  ['TikTok Help Center, About AI-generated content', 'https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content'],
  ['Kapwing, TikTok playlists', 'https://www.kapwing.com/resources/tiktok-playlists/'],
  ['vidIQ, How to get more views on YouTube Shorts', 'https://vidiq.com/blog/post/get-more-views-youtube-shorts/'],
  ['vidIQ, Looping YouTube Shorts', 'https://vidiq.com/blog/post/double-youtube-watch-time-looping-shorts'],
  ['Metricool, YouTube trends 2026', 'https://metricool.com/youtube-trends/'],
  ['YouTube Help, Add a related video to your Shorts', 'https://support.google.com/youtube/answer/14075157'],
  ['YouTube Help, Disclosing altered or synthetic content', 'https://support.google.com/youtube/answer/14328491'],
  ['Buffer, Instagram image size guide 2026 (3:4 grid)', 'https://buffer.com/resources/instagram-image-size/'],
];
for (const [title, url] of sources) {
  children.push(new Paragraph({
    numbering: { reference: 'bullets', level: 0 }, spacing: { after: 30 },
    children: [new ExternalHyperlink({ link: url, children: [new TextRun({ text: title, font: FONT, size: 18, color: '1D4ED8', underline: {} })] })],
  }));
}

const doc = new Document({
  creator: 'Atomarium',
  title: 'Atomarium: how to get more engagement',
  styles: {
    default: { document: { run: { font: FONT, size: 22, color: INK } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 28, bold: true, color: ACCENT },
        paragraph: { spacing: { before: 300, after: 120 }, keepNext: true, keepLines: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FONT, size: 23, bold: true, color: ACCENT },
        paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, keepLines: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 360, hanging: 240 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1300, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      new TextRun({ text: 'Atomarium engagement research  |  page ', font: FONT, size: 16, color: MUTED }),
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: MUTED }),
    ] })] }) },
    children,
  }],
});

Packer.toBuffer(doc).then(buf => { fs.writeFileSync(process.argv[2], buf); console.log('wrote', process.argv[2]); });
