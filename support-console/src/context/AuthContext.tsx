import React, { createContext } from 'react';

export const AuthContext = createContext<{
  user: any;
  isAdmin: boolean;
  setUser: (user: any) => void;
}>({
  user: null,
  isAdmin: false,
  setUser: () => {},
});
