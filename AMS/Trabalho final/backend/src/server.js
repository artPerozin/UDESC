const app = require('./app');
const config = require('./config');

app.listen(config.porta, () => console.log(`API ouvindo em http://localhost:${config.porta}/api`));
