// 夜間揚重: 管理者・搬入業者・揚重業者の端末を同時につないだ通し試験(偽の Firebase)
require("../yoju/scenario.js")(require("../yoju/sim.js")(8126)).catch(e => { console.log("Error: " + (e.message || e)); process.exit(1) });
