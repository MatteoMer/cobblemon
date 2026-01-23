'use client';

import { useState, useMemo, useRef, useEffect } from 'react';

interface PokemonSearchProps {
  pokemon: string[];
  onSelect: (pokemon: string) => void;
  initialValue?: string;
}

export function PokemonSearch({ pokemon, onSelect, initialValue = '' }: PokemonSearchProps) {
  const [query, setQuery] = useState(initialValue);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const filteredPokemon = useMemo(() => {
    if (!query.trim()) return pokemon.slice(0, 20);

    const lowerQuery = query.toLowerCase();
    return pokemon
      .filter(p => p.toLowerCase().includes(lowerQuery))
      .sort((a, b) => {
        // Prioritize exact start matches
        const aStarts = a.toLowerCase().startsWith(lowerQuery);
        const bStarts = b.toLowerCase().startsWith(lowerQuery);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return a.localeCompare(b);
      })
      .slice(0, 20);
  }, [pokemon, query]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [filteredPokemon]);

  const handleSelect = (name: string) => {
    setQuery(name);
    setIsOpen(false);
    onSelect(name);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev =>
          prev < filteredPokemon.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredPokemon[highlightedIndex]) {
          handleSelect(filteredPokemon[highlightedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        break;
    }
  };

  // Scroll highlighted item into view
  useEffect(() => {
    if (listRef.current && isOpen) {
      const item = listRef.current.children[highlightedIndex] as HTMLElement;
      if (item) {
        item.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex, isOpen]);

  return (
    <div className="relative w-full max-w-md">
      <label htmlFor="pokemon-search" className="block text-sm font-medium text-gray-300 mb-2">
        Search Pokemon
      </label>
      <input
        ref={inputRef}
        id="pokemon-search"
        type="text"
        value={query}
        onChange={e => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setTimeout(() => setIsOpen(false), 200)}
        onKeyDown={handleKeyDown}
        placeholder="Type a Pokemon name..."
        className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        autoComplete="off"
      />

      {isOpen && filteredPokemon.length > 0 && (
        <ul
          ref={listRef}
          className="absolute z-10 w-full mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-lg max-h-60 overflow-auto"
        >
          {filteredPokemon.map((name, index) => (
            <li
              key={name}
              onClick={() => handleSelect(name)}
              className={`px-4 py-2 cursor-pointer capitalize ${
                index === highlightedIndex
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-200 hover:bg-gray-700'
              }`}
            >
              {name}
            </li>
          ))}
        </ul>
      )}

      {isOpen && query && filteredPokemon.length === 0 && (
        <div className="absolute z-10 w-full mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-lg px-4 py-3 text-gray-400">
          No Pokemon found
        </div>
      )}
    </div>
  );
}
