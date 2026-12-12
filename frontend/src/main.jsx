import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import App from './App';
import { setUnauthorizedHandler } from './services/api';
import { logout } from './store/authSlice';
import { store } from './store/store';
import './index.css';

setUnauthorizedHandler(() => store.dispatch(logout()));

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
