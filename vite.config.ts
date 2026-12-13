import {defineConfig} from 'vite'
export default defineConfig({
 server:{watch:{ignored:['**/.venv/**','**/cache/**','**/evidence/**','**/docs/**']}},
 build:{target:'es2022',chunkSizeWarningLimit:850,
  rolldownOptions:{output:{codeSplitting:{groups:[
   {name:'engine',test:/node_modules[\\/]three[\\/]/},
   {name:'survey',test:/[\\/]data[\\/][^\\/]+\.json$/}
  ]}}}
 }
})
