// What a person would write after reading the drafted quotation document and questions (synthetic answers).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function answerQuotation(dir: string): void {
  let doc = readFileSync(join(dir, 'business-doc.md'), 'utf8');
  doc = doc
    .replace(/<to confirm: who uses this app[^>]*>/, 'Salespeople prepare quotations from the price list, send them and record whether they were won or lost. Replaces one workbook per quote.')
    .replace('- <to confirm: role>: <to confirm: what this role can do, and on whose records>', '- Salesperson: creates and sends their own quotations\n- Sales manager: sees and edits all quotations in their branch')
    .replace(/- BR-3: Quote!C11 = ROUND\(C10\*0\.08,0\) \(EV-003\)/, '- BR-3: Tax = ROUND(total × tax rate from the accounting settings, 0); the 8% typed in the workbook becomes that setting (EV-003) (new requirement)')
    .replace(/- BR-6: Lines\[Unit price\] = IFERROR\(VLOOKUP\(\[Item code\],Items!A:C,3,FALSE\),0\) \(EV-006\)/, '- BR-6: Lines[Unit price] = the item\'s price; a quotation with an item that has no price cannot be sent (EV-006)');
  writeFileSync(join(dir, 'business-doc.md'), doc);
  const answers: Record<string, string> = {
    'Q1': 'Accounting settings; it changes by law.',
    'Q2': 'Refuse to send the quotation.',
    'Q3': 'Yes.',
    'Q4': 'Salesperson: own; manager: branch.',
    'Q5': 'Reference data: the price list.',
  };
  const qs = readFileSync(join(dir, 'questions.md'), 'utf8').split('\n').map((l) => {
    const m = /^\| (Q\d+) \|/.exec(l);
    return m && answers[m[1]] ? l.replace(/\| \|$/, `| ${answers[m[1]]} |`) : l;
  });
  writeFileSync(join(dir, 'questions.md'), qs.join('\n'));
}
