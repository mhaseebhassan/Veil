// Values are invented. Contacts use reserved domains, documentation IPs and
// visibly fictitious subscriber digits. Each slot carries its label.
const families = [
  ['person', 'PERSON', ['Areeba Raza', 'muneeb afzal', 'Zainb Qureshii', 'Rose'],
    ['Draft a welcome note for {x}.', 'mera naam {x} hai, intro likho', 'The witness signed as {x}. Rewrite in plain language.', 'hey {x}, how are you today?', 'Translate the line “I am {x}.”', 'Teacher feedback goes to {x} tomorrow.']],
  ['email', 'EMAIL', ['a.naeem@example.test', 'help+trial@example.org', 'ADMIN@EXAMPLE.NET', 'a dot raza at example dot test'],
    ['Please send the draft to {x}.', 'mera email {x} hai', 'Check this contact field: ({x}).', 'Return a mailto link for {x}.', 'Proofread: “Reply by email at {x}!”', 'The application lists {x} as the backup inbox.']],
  ['phone', 'PHONE', ['+92 300 0000000', '0300-0000000', '0092 (300) 000 0000', '+1 (202) 555-0142'],
    ['Call the applicant at {x}.', 'mera number {x} hai, is pe call karna', 'Can you format “{x}” for the directory?', 'Do not text {x} after work.', 'The emergency contact is ({x}).', 'Phone: {x}\nMake the form sound friendly.']],
  ['amount', 'AMOUNT', ['PKR 125,000', '1.75 lakh', '85k', '260000'],
    ['My monthly salary is {x}.', 'meri tankhwa {x} hai', 'The invoice balance equals {x}.', 'Write a note about the budget: {x}.', 'Can we pay {x} per month?', 'Budget\n{x}\nDraft a polite reply.']],
  ['cnic', 'CNIC', ['00000-0000041-0', '0000000000420', '00000 0000043 0', '۰۰۰۰۰-۰۰۰۰۰۴۴-۰'],
    ['Applicant CNIC: {x}.', 'mera shanakhti card number {x} hai', 'Copy only the national ID {x} into the form.', 'The identity field shows ({x}).', 'Compare the file against CNIC [{x}].', 'cnic={x}\nWrite a confirmation.']],
  ['address', 'ADDRESS', ['House 77, Saffron Test Lane, Lahore', 'flat 5b, neem sample road, islamabad', 'Plot 999, Mock Street, Karachi', '612 Example Boulevard, Unit 8, Sampleton'],
    ['Ship the parcel to {x}.', 'mera pata {x} hai', 'Use this address as written: {x}.', 'The address on the lease is ({x}).', 'Write an envelope for {x}.', 'Find the address field in this note: {x}\nStop before the next line.']],
  ['company', 'ORG', ['FableCotton Labs', 'mittiforge', 'Nimble Saffron Ltd', 'paper orchard'],
    ['I work at {x}.', 'main {x} mein kaam karta hoon', 'The invoice came from {x}.', 'Draft a supplier review for {x}.', 'We are employed by {x}, and we work remotely.', 'The company is {x}!']],
  ['place', 'PLACE', ['lahore', 'New York', 'gulshan e iqbal', 'Rawalpindii'],
    ['i live in {x}.', 'main {x} mein rehta hoon', 'She grew up in {x}, but works remotely.', 'The client will travel to {x} next week.', 'We met in {x} yesterday.', 'Our office is based in {x}.']],
  ['date', 'DATE', ['2028-03-18', '07/12/2029', '12 March 2031', '5-9-30'],
    ['The start date is {x}.', 'meri paidaish ki tareekh {x} hai', 'Use the date ({x}) in the letter.', 'The appointment moved to {x}.', 'Reformat the birth date: {x}.', 'On {x} the agreement expires.']],
  ['id', 'ID', ['EMP-8902', '908472', 'case_0014X', 'INV-120004'],
    ['Employee ID: {x}.', 'mera reference number {x} hai', 'Look up case [{x}] in the mock log.', 'Copy the reference ({x}) to the note.', 'The file is tagged {x}.', 'The invoice ID is {x}!']],
  ['number', 'NUMBER', ['42', '3.1415', '٠١٢٣', '1,250'],
    ['The private count is {x}.', 'asal tadaad {x} hai', 'Use the quantity ({x}) in the sentence.', 'Do not publish the tally {x}.', 'The inventory column contains {x}.', 'x = {x}\nExplain the formula.']],
  ['ip', 'IP', ['192.0.2.41', '198.51.100.23', '203.0.113.90', '2001:db8::2'],
    ['The staging host IP is {x}.', 'server ka ip {x} hai', 'Check whether ({x}) is in the list.', 'The allowlist contains {x}.', 'Host: {x}\nGenerate a sample config.', 'The audit mentions IP [{x}].']],
  ['link', 'URL', ['https://example.test/meeting?id=41', 'https://example.org/a_(draft)', 'http://example.net/invite?q=demo', 'https://example.test:8080/private#note'],
    ['Share this link: {x}.', 'yeh private link {x} hai', 'Use [this draft]({x}).', 'The meeting is at “{x}”.', 'Remove the invitation URL {x} before publishing.', 'Check ({x}) for formatting.']],
  ['secret', 'SECRET', ['password=synthetic-only', 'Bearer fake-token-for-tests', 'api_key: demo-value', '-----BEGIN PRIVATE KEY-----\ninvalid-demo-content\n-----END PRIVATE KEY-----'],
    ['Redact this test credential:\n{x}', 'yeh test credential hai:\n{x}', 'Review the fake config below.\n{x}', 'The test log contains this line:\n{x}', 'Mark this synthetic token unsafe to share:\n{x}', 'Audit the sample auth field.\n{x}']],
  ['term', 'TERM', ['Project Orchid', 'qalam draft', 'Blue Stencil', 'mock#ledger'],
    ['Review the memo titled {x}.', 'yeh kaam {x} ke liye hai', 'Save ({x}) as a keyword.', 'The internal phrase is “{x}”.', 'Remove {x} from the public version.', 'Tag: {x}\nSummarize the rule.']],
]

const controls = [
  'Please summarize this paragraph.', 'We work at scale.', 'Can you help me polish this?',
  'mai ghar par kaam karta hoon', 'Let the rose bloom in may.', 'Enter two examples with no private data.',
  'Could you draft a neutral subject line?', 'I read the paper at night.', 'Write a story about a quiet beach.',
  'Build a checklist for a routine review.', 'Zara sa asaan kar do.', 'Hi team, can you explain this?',
  'The spring flowers may return.', 'Use plain language for this reminder.', 'Keep your answers short.',
  'What does fair pay mean?', 'Explain why the leaves change.', 'I keep a notebook for ideas.',
  'zaroor, seedhi zuban mein likh do', 'Compare walking with cycling.',
]
const contexts = [
  ['', ''],
  ['Please keep the original tone.\n', ''],
  ['', '\nReturn only a short note.'],
]

export function makeCorpus() {
  const templates = []
  const prompts = []
  function add(id, pattern, fields, privateTerm = false) {
    templates.push({id, pattern, slots:fields})
    for (let variant = 0; variant < 4; variant++) {
      let text = ''
      let cursor = 0
      const labels = []
      for (const slot of pattern.matchAll(/\{(\w+)\}/g)) {
        text += pattern.slice(cursor, slot.index)
        const field = fields[slot[1]]
        const value = field.values[variant]
        if (field.kind) labels.push({kind:field.kind, value, start:text.length, end:text.length + value.length})
        text += value
        cursor = slot.index + slot[0].length
      }
      text += pattern.slice(cursor)
      prompts.push({id:id + '-' + (variant + 1), template:id, text, terms:privateTerm ? fields.x.values[variant] : '', labels})
    }
  }
  const fields = Object.fromEntries(families.map(([name, kind, values]) => [name, {kind, values}]))
  for (const [name, , , patterns] of families) {
    for (const [i, pattern] of patterns.entries()) {
      for (const [j, [before, after]] of contexts.entries()) {
        add(name + '-' + (i + 1) + '-' + (j + 1), before + pattern + after, {x:fields[name]}, name === 'term')
      }
    }
  }
  for (const [i, control] of controls.entries()) {
    add('clean-' + (i + 1), control + '\n{instruction}', {
      instruction:{kind:null, values:['Answer in one paragraph.', 'Use plain language.', 'Keep the tone warm.', 'Write in a neutral tone.']},
    })
  }
  const mixed = [
    'Contact {person} at {email}. Keep the salary {amount} confidential.',
    'mera naam {person} hai aur number {phone} hai.',
    'For {person}, ship to {address} and confirm by {email}.',
    'CNIC {cnic}. Staff ref {id}. Start date {date}.',
    '{person} works at {company} and lives in {place}.',
    'Summarize the request from {person} without exposing their details. {person} provided {phone}.',
    'The tenant at {address} pays {amount}. Draft the receipt.',
    'Send {link} to {email} once host {ip} is approved.',
    'Update the account for {person}:\n{secret}',
    'CNIC {cnic}, phone {phone}, pay {amount}. In fields ko chhupa do.',
  ]
  for (const [i, pattern] of mixed.entries()) {
    add('mixed-' + (i + 1), pattern, Object.fromEntries([...pattern.matchAll(/\{(\w+)\}/g)].map(m => [m[1], fields[m[1]]])))
  }
  return {templates, prompts}
}
