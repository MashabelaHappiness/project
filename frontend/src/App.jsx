import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Reset from './pages/Reset';
import Analyze from './pages/Analyze';
import Results from './pages/Results';
import History from './pages/History';
import Performance from './pages/Performance';
import Insights from './pages/Insights';
import Methodology from './pages/Methodology';
import Admin from './pages/Admin';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/reset" element={<Reset />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/analyze" element={<Analyze />} />
        <Route path="/detector" element={<Analyze />} />
        <Route path="/history" element={<History />} />
        <Route path="/results" element={<Results />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/performance" element={<Performance />} />
        <Route path="/methodology" element={<Methodology />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}

