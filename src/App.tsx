import { createHashRouter, Navigate, RouterProvider } from 'react-router';
import { Instructor } from './pages/Instructor';
import { LehraStudio } from './pages/LehraStudio';
import { Landing } from './pages/Landing';
import { Student } from './pages/Student';

const router = createHashRouter([
  { path: '/', element: <Landing /> },
  { path: '/instructor', element: <Instructor /> },
  { path: '/instructor/lehra', element: <LehraStudio /> },
  { path: '/student', element: <Student /> },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export const App = () => <RouterProvider router={router} />;
