import { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
export const scopeOf = path => /^\/(citizen|admin|officer)(\/|$)/.exec(path)?.[1] ?? 'public';
// Track entries, not just the last pathname, so repeated back presses and POP work.
export function recordNavigation(history, entry, type) {
  const { entries, index } = history;
  if (entries[index]?.key === entry.key) return history;
  if (type === 'POP') {
    const found = entries.findIndex(item => item.key === entry.key);
    return found >= 0 ? { entries, index: found } : { entries: [entry], index: 0 };
  }
  if (type === 'REPLACE' && index >= 0) {
    const next = [...entries]; next[index] = entry; return { entries: next, index };
  }
  const next = [...entries.slice(0, index + 1), entry];
  return { entries: next, index: next.length - 1 };
}
const HistoryContext = createContext(null);
export function NavigationHistory({children}) {
  const location = useLocation(); const type = useNavigationType(); const navigate = useNavigate();
  const history = useRef({entries:[], index:-1});
  useLayoutEffect(() => {
    history.current = recordNavigation(history.current, {key:location.key, path:location.pathname}, type);
    window.scrollTo({top:0, behavior:'instant'});
  }, [location.key, location.pathname, type]);
  function goBack(fallback) {
    const {entries,index} = history.current;
    const previous = entries[index-1];
    if (previous && scopeOf(previous.path) === scopeOf(location.pathname)) navigate(-1);
    else navigate(fallback,{replace:true});
  }
  return <HistoryContext.Provider value={goBack}>{children}</HistoryContext.Provider>;
}
export function useSafeBack(){return useContext(HistoryContext);}
  