import { Routes, Route, BrowserRouter } from 'react-router';
import Layout from './Layout';

import './App.css'
import FileUpload from './components/FileUpload';
import {ApiHealth} from './hooks/Backend'

export default function App() {
  const [apiHealth, apiStatus] = ApiHealth();
  
  if (!apiStatus) { alert("WARNING: Backend API offline, this application will not work!\nReport issue to Digital Innovations & Optimization if this persists!") }
  console.log(apiHealth);

  return (
    <BrowserRouter 
      basename={import.meta.env.BASE_URL}
    >
      <title> LOAProtect </title>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<FileUpload />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
