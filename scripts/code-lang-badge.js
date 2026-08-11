/* 给 <figure class="highlight LANG"> 注入 data-lang 属性，
 * 供代码块复制按钮显示语言名（JS、Bash 等）。 */
var LABEL = {
  javascript:'JS', js:'JS', typescript:'TS', ts:'TS',
  bash:'Bash', shell:'Shell', sh:'Shell', zsh:'Zsh',
  python:'Python', py:'Py',
  css:'CSS', scss:'SCSS', sass:'Sass', less:'Less',
  html:'HTML', xml:'XML', svg:'SVG',
  json:'JSON', jsonc:'JSONC', json5:'JSON5',
  yaml:'YAML', yml:'YAML', markdown:'MD', md:'MD',
  java:'Java', go:'Go', rust:'Rust', rs:'Rust',
  c:'C', cpp:'C++', 'c++':'C++', cxx:'C++', csharp:'C#', cs:'C#',
  php:'PHP', ruby:'Ruby', rb:'Ruby', swift:'Swift',
  kotlin:'Kotlin', kt:'Kotlin', scala:'Scala',
  sql:'SQL', mysql:'MySQL', pgsql:'PgSQL',
  dockerfile:'Docker', docker:'Docker', makefile:'Make', make:'Make',
  diff:'Diff', patch:'Patch', nginx:'Nginx',
  ini:'INI', toml:'TOML', env:'ENV',
  graphql:'GraphQL', gql:'GQL', proto:'Proto', protobuf:'Protobuf',
  plaintext:'Text', text:'Text', plain:'Text', txt:'Text'
};

function langLabel(l) {
  return LABEL[l.toLowerCase()] || l.charAt(0).toUpperCase() + l.slice(1);
}

hexo.extend.filter.register('after_post_render', function(data) {
  data.content = data.content.replace(
    /<figure class="highlight ([a-zA-Z0-9_+#-]+)"/g,
    function(m, lang) {
      return '<figure class="highlight ' + lang + '" data-lang="' + langLabel(lang) + '"';
    }
  );
  return data;
}, 100);
