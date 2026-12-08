import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';

/* 不用 StrictMode：dev 下 effect 双调用会让 iframe 被重复创建/销毁 */
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<App />);
