import React, { createContext, useContext } from 'react';

const NavigationContext = createContext(null);

export const NavigationProvider = ({ value, children }) => (
  <NavigationContext.Provider value={value}>
    {children}
  </NavigationContext.Provider>
);

export const useAppNavigation = () => useContext(NavigationContext);
