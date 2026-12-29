export const levels = {
  basic: {name:'Basic', short:'Contact details', help:'Masks contact details, amounts, links, credentials and private terms.'},
  balanced: {name:'Balanced', short:'Names and companies too', help:'Adds local detection for names, companies and addresses.'},
  strict: {name:'Strict', short:'Dates, places and IDs too', help:'Also masks dates, places, IDs and capitalized words. Blocks suspected credentials.'},
}

export function protectionLevel(value) {
  return Object.hasOwn(levels, value) ? value : 'balanced'
}

export function populateLevels(select) {
  select.classList.add('protection-level')
  select.replaceChildren(...Object.entries(levels).map(([value, {name, short}]) =>
    new Option(name + ' · ' + short, value)))
}

export const protectionKey = provider => 'veil-level:' + (provider || 'generic')
export const sendImmediatelyKey = 'veil-send-without-review'
