import { codeGrid } from './code-grid';

self.onmessage = ({ data: item }) => {
  const grid = codeGrid(item.link);
  self.postMessage({ item, grid }, [grid.cells.buffer]);
};
