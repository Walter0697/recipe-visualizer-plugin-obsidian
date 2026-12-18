import {Plugin, MarkdownRenderChild, MarkdownView, Modal, Notice, TFile, type App, type Editor} from 'obsidian';
import {createRecipeController, mountRecipeControls, mountRecipeView} from '@kumo-hq/recipe-visualizer';
import {markdownBlock, parseDocument, replaceBlock, serializeDocument, type RecipeDocument} from './document.ts';
import './plugin.css';
import '@kumo-hq/recipe-visualizer/style.css';

const message = (e: unknown) => e instanceof Error ? e.message : String(e);
class ImportModal extends Modal {
  constructor(app: App, private readonly insert: (doc:RecipeDocument)=>void) {super(app);}
  onOpen() {
    this.titleEl.setText('Import recipe');
    const root=this.contentEl;
    root.addClass('rv-import');
    root.createEl('p',{text:'Paste or upload Recipe JSON (or a combined recipe file). Display JSON is optional.'});
    const field=(label:string)=>{
      const wrap=root.createEl('label',{cls:'rv-import-field'});
      wrap.createSpan({text:label});
      const area=wrap.createEl('textarea',{attr:{rows:'7',spellcheck:'false'}});
      const input=wrap.createEl('input',{attr:{type:'file',accept:'.json,application/json'}});
      const readFile=async ()=>{
        const file=input.files?.[0];if(!file)return;
        if(file.size>1024*1024){new Notice('JSON exceeds 1 MB.');return;}
        try{area.value=await file.text();}catch(e){new Notice(message(e));}
      };
      input.addEventListener('change',()=>{void readFile();});
      return area;
    };
    const recipe=field('Recipe JSON'), display=field('Display JSON (optional)');
    const error=root.createDiv({cls:'rv-import-error',attr:{role:'alert'}});
    const button=root.createEl('button',{text:'Insert recipe',cls:'mod-cta'});
    button.onclick=()=>{try{this.insert(parseDocument(recipe.value,display.value));this.close();}catch(e){error.setText(message(e));}};
  }
  onClose(){this.contentEl.empty();}
}
class RecipeBlock extends MarkdownRenderChild {
  private dispose: (()=>void)[]=[];
  constructor(container:HTMLElement, private readonly app:App, private readonly source:string, private readonly path:string){super(container);}
  onload(){
    const host=this.containerEl;
    try{
      const doc=parseDocument(this.source);
      const controller=createRecipeController(doc.recipe,doc.display);
      host.addClass('rv-obsidian-block');
      if(doc.display.controls?.title!==false)host.createEl('h3',{text:doc.recipe.title});
      const controls=host.createDiv({cls:'rv-obsidian-controls'});
      this.dispose.push(mountRecipeControls(controls,controller));
      const view=host.createDiv({cls:'rv-obsidian-view'});
      this.dispose.push(mountRecipeView(view,controller));
      const actions=host.createDiv({cls:'rv-obsidian-actions'});
      const copy=actions.createEl('button',{text:'Copy recipe JSON'});
      const copyRecipe=async()=>{try{await navigator.clipboard.writeText(serializeDocument({...doc,display:controller.display}));copy.setText('Copied');}catch(e){new Notice(message(e));}};
      copy.onclick=()=>{void copyRecipe();};
      const save=actions.createEl('button',{text:'Save display settings'});
      const saveSettings=async()=>{
        save.disabled=true;
        try{
          const replacement=markdownBlock({...doc,display:controller.display});
          const active=this.app.workspace.getActiveViewOfType(MarkdownView);
          if(active?.file?.path===this.path && active.getMode()==='source'){
            const editor=active.editor;
            const before=editor.getValue(), after=replaceBlock(before,this.source,replacement);
            if(before!==after){
              // Replace just the differing region, preserving the surrounding note and editor state.
              let start=0;while(start<before.length&&start<after.length&&before[start]===after[start])start++;
              let end=0;while(end<before.length-start&&end<after.length-start&&before[before.length-1-end]===after[after.length-1-end])end++;
              editor.replaceRange(after.slice(start,after.length-end),editor.offsetToPos(start),editor.offsetToPos(before.length-end));
            }
          }else{
            const file=this.app.vault.getAbstractFileByPath(this.path);
            if(!(file instanceof TFile))throw new Error('Source note not found.');
            await this.app.vault.process(file,note=>replaceBlock(note,this.source,replacement));
          }
          new Notice('Recipe display settings saved.');
        }catch(e){new Notice(message(e));}finally{save.disabled=false;}
      };
      save.onclick=()=>{void saveSettings();};
    }catch(e){
      this.unloadView();
      host.empty();host.createEl('p',{text:'Recipe Visualizer: '+message(e),cls:'rv-import-error'});
      host.createEl('pre',{text:this.source});
    }
  }
  private unloadView(){for(const fn of this.dispose.splice(0).reverse())fn();}
  onunload(){this.unloadView();}
}
export default class RecipeVisualizerPlugin extends Plugin {
  onload(){
    this.registerMarkdownCodeBlockProcessor('recipe-visualizer',(source,el,ctx)=>{
      ctx.addChild(new RecipeBlock(el,this.app,source,ctx.sourcePath));
    });
    this.addCommand({id:'import-recipe',name:'Import recipe JSON into current note',editorCallback:(editor:Editor)=>{
      new ImportModal(this.app,doc=>editor.replaceSelection('\n'+markdownBlock(doc)+'\n')).open();
    }});
  }
}
