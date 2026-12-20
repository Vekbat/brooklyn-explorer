import {defineConfig} from 'vite'
export default defineConfig({
 server:{watch:{ignored:['**/.venv/**','**/cache/**','**/evidence/**','**/docs/**']}},
 build:{target:'es2022',chunkSizeWarningLimit:850,
  rolldownOptions:{output:{codeSplitting:{groups:[
   {name:'engine',test:/node_modules[\\/]three[\\/]/},
   {name:'survey',test:/[\\/]data[\\/][^\\/]+\.json$/},
   // Keep the modeled districts cacheable across changes to the viewer.
   // Their shared geometry helpers belong here to avoid importing the entry.
   {name:'districts',includeDependenciesRecursively:true,
    test:/[\\/]src[\\/](?:landmarks|archway|ashland|atlantic|civic|concord|dumbo|current|brownstones|citypoint|willoughby|fulton|parkwalk|towerDetails|terminal|vinegar)\.ts$/}
  ]}}}
 }
})
