import React from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './pages/App.js';
import Dashboard from './pages/Dashboard.js';
import NewReservation from './pages/NewReservation.js';
import Tables from './pages/Tables.js';
import Customers from './pages/Customers.js';
import './index.css';

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'reservations/new', element: <NewReservation /> },
      { path: 'tables', element: <Tables /> },
      { path: 'customers', element: <Customers /> },
    ],
  },
]);

const client = new QueryClient();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>
);

