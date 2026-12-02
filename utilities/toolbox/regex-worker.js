self.onmessage = ({data:{pattern,flags,text}}) => {
  try {
    const regex = new RegExp(pattern,flags);
    const matches = regex.global ? text.matchAll(regex) : [regex.exec(text)].filter(Boolean);
    const rows = [];
    for (const match of matches) {
      const captures = match.slice(1).map(value => value === undefined ? '(unmatched)' : JSON.stringify(value));
      rows.push('[' + match.index + '] ' + JSON.stringify(match[0]) + (captures.length ? ' · ' + captures.join(', ') : ''));
      if (rows.length === 500) break;
    }
    self.postMessage({text:rows.length ? rows.join('\n') + (rows.length === 500 ? '\nShowing the first 500 matches.' : '') : 'No matches.'});
  } catch (error) {
    self.postMessage({error:error.message});
  }
};
