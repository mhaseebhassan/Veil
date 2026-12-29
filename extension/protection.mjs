export const levels = {
  basic: {name:'Basic', short:'Contact details, links and numbers', help:'Masks contact details, numbers, salaries, links, credentials and private terms.'},
  balanced: {name:'Balanced', short:'Adds names, companies and home locations', help:'Masks names, companies, home locations, contacts, links and numbers.'},
  strict: {name:'Strict', short:'Adds places, dates and IDs', help:'Adds places, dates, IDs and capitalized words. Check for extra matches.'},
}

export function protectionLevel(value) {
  return Object.hasOwn(levels, value) ? value : 'balanced'
}

export function populateLevels(select) {
  select.classList.add('protection-level')
  select.replaceChildren(...Object.entries(levels).map(([value, {name, short}]) => {
    const option = new Option(name, value)
    option.dataset.description = short
    option.title = short
    return option
  }))
}

export const protectionKey = provider => 'veil-level:' + (provider || 'generic')
export const sendImmediatelyKey = 'veil-send-without-review'
