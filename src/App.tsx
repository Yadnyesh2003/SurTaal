import { createHashRouter, Navigate, RouterProvider } from 'react-router';
import { Instructor } from './pages/Instructor';
import { Landing } from './pages/Landing';
import { Student } from './pages/Student';

const router = createHashRouter([
  { path: '/', element: <Landing /> },
  { path: '/instructor', element: <Instructor /> },
  { path: '/student', element: <Student /> },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export const App = () => <RouterProvider router={router} />;
