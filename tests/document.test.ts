import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseDocument,serializeDocument,markdownBlock,replaceBlock} from '../src/document.ts';
const recipe={title:'Garlic noodles',ingredients:[{id:'noodles',label:'Noodles',quantity:{amount:100,unit:'g'}}],actions:[{id:'cook',label:'Cook',uses:['noodles'],after:[],duration:5},{id:'serve',label:'Serve',uses:[],after:['cook'],duration:0}],final:'serve',servings:{mode:'adjustable',base:2}};
test('legacy recipe and separate display import',()=>{const d=parseDocument(JSON.stringify(recipe),'{"view":"gantt","servings":4}');assert.equal(d.recipe.title,recipe.title);assert.equal(d.display.view,'gantt');assert.equal(d.display.servings,4);});
test('roundtrip wrapper preserves independent documents',()=>{const d=parseDocument(JSON.stringify({recipe,display:{view:'graph',ingredientOverlay:false}}));assert.deepEqual(parseDocument(serializeDocument(d)),d);});
test('invalid data rejected',()=>{assert.throws(()=>parseDocument('{}'));assert.throws(()=>parseDocument(JSON.stringify(recipe),'{"view":"invalid"}'));assert.throws(()=>parseDocument('x'.repeat(1024*1024+1)));});
test('safe source update preserves neighboring notes',()=>{const d=parseDocument(JSON.stringify(recipe));const block=markdownBlock(d);const original=serializeDocument(d);const next=markdownBlock({...d,display:{view:'gantt'}});assert.equal(replaceBlock('before\n'+block+'\nafter',original,next),'before\n'+next+'\nafter');assert.throws(()=>replaceBlock(block+'\n'+block,original,next));assert.throws(()=>replaceBlock(next,original,block));});

test("display changes leave original recipe JSON untouched",()=>{const d=parseDocument(JSON.stringify(recipe));assert.deepEqual(JSON.parse(serializeDocument({...d,display:{view:"gantt"}})).recipe,recipe);});

test("does not edit a recipe fence inside a Markdown example",()=>{const d=parseDocument(JSON.stringify(recipe));const block=markdownBlock(d);const example="````markdown\n"+block+"\n````";assert.throws(()=>replaceBlock(example,serializeDocument(d),block));});
