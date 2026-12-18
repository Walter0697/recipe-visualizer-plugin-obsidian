import {validateRecipe, validateDisplay, type Recipe, type DisplayConfig} from '@kumo-hq/recipe-visualizer';

export interface RecipeDocument { recipe: Recipe; display: DisplayConfig; sourceRecipe?: unknown }
const MAX = 1024 * 1024;
function json(input: string): unknown {
  if (new TextEncoder().encode(input).length > MAX) throw new Error('JSON exceeds 1 MB.');
  return JSON.parse(input);
}
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
export function parseDocument(input: string, displayInput?: string): RecipeDocument {
  const value = json(input);
  const wrapped = record(value) && Object.hasOwn(value, 'recipe');
  const sourceRecipe = wrapped ? value.recipe : value;
  const recipe = validateRecipe(sourceRecipe);
  const display = validateDisplay(displayInput?.trim() ? json(displayInput) : wrapped ? (value.display ?? {}) : {});
  return {recipe, display, sourceRecipe};
}
export function serializeDocument(doc: RecipeDocument): string {
  const sourceRecipe = doc.sourceRecipe ?? doc.recipe;
  validateRecipe(sourceRecipe);
  return JSON.stringify({recipe: sourceRecipe, display: validateDisplay(doc.display)}, null, 2);
}
export function markdownBlock(doc: RecipeDocument): string {
  const json = serializeDocument(doc);
  // A label or note can contain a backtick run. Choose a fence longer than any run.
  const fence = '`'.repeat(Math.max(3, ...Array.from(json.matchAll(/`+/g), x => x[0].length + 1)));
  return fence + 'recipe-visualizer\n' + json + '\n' + fence;
}
export function replaceBlock(note: string, original: string, replacement: string): string {
  const normalized = note.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const matches: {start:number; end:number}[] = [];
  for (let i=0; i<lines.length; i++) {
    const m = /^( {0,3})(`{3,}|~{3,})(.*)$/.exec(lines[i]);
    if (!m) continue;
    let end=i+1;
    const closing = new RegExp('^ {0,3}' + m[2][0] + '{' + m[2].length + ',}\\s*$');
    while(end<lines.length && !closing.test(lines[end])) end++;
    if(end>=lines.length) break;
    if(m[3].trim()==='recipe-visualizer' && lines.slice(i+1,end).join('\n').trim()===original.trim()) matches.push({start:i,end});
    i=end;
  }
  if(matches.length!==1) throw new Error('The recipe block changed or is duplicated. Open the latest note in source mode and edit the JSON instead.');
  const {start,end}=matches[0];
  lines.splice(start,end-start+1,replacement);
  const result=lines.join('\n');
  return note.includes('\r\n')?result.replace(/\n/g,'\r\n'):result;
}
