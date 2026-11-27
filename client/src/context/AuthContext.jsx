import {
  createContext,
  useContext,
  useState,
} from "react";

const AuthContext = createContext();


export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(
    JSON.parse(
      localStorage.getItem("civifix_user")
    ) || null
  );


  const [token, setToken] = useState(
    localStorage.getItem("civifix_token")
  );


  const login = (data) => {

    localStorage.setItem(
      "civifix_token",
      data.token
    );

    localStorage.setItem(
      "civifix_user",
      JSON.stringify(data.user)
    );

    setToken(data.token);

    setUser(data.user);
  };


  const logout = () => {

    localStorage.removeItem(
      "civifix_token"
    );

    localStorage.removeItem(
      "civifix_user"
    );

    setToken(null);

    setUser(null);
  };


  return (

    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        isAuthenticated: !!token,
      }}
    >

      {children}

    </AuthContext.Provider>

  );
};


export const useAuth = () => {

  return useContext(AuthContext);

};