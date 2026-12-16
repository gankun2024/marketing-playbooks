import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import formats from './src/formats.json' with {type:'json'}
const workflow = readFileSync('src/workflow.md','utf8')
const policy = readFileSync('src/model-policy.md','utf8')
// 将公共流程打包到每个技能，单独安装时无需访问仓库根目录。
for(const {slug,title,description,duration,beats,check,example} of formats){
  const name = 'ugc-'+slug
  const dir = 'skills/'+name
  mkdirSync(dir,{recursive:true})
  const body = [
    '---','name: '+name,'description: Create or remix a UGC '+title.toLowerCase()+' video with Hypit and Cuty CLI. '+description,'---','',
    '# '+title,'',description,'','Example request — '+example,'',
    '## Default '+duration+'s storyboard','',...beats.map(b=>'- '+b),'',check,'', policy.replaceAll('{{duration}}', String(duration)), workflow
  ].join('\n')
  writeFileSync(dir+'/SKILL.md',body)
}
