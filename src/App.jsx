import React, { useState, useEffect, useRef } from 'react';

// decode standard HTML characters returned from Hacker News
const decodeHTML = (html) => {
  if (!html) return '';
  return html
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/')
    .replace(/&quot;/g, '"');
};

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  // yeh localStorage se data nikalega (v2 version)
  const [savedJobs, setSavedJobs] = useState(() => {
    const local = localStorage.getItem('naukri_saved_jobs_v2');
    return local ? JSON.parse(local) : [];
  });

  const [appliedJobs, setAppliedJobs] = useState(() => {
    const local = localStorage.getItem('naukri_applied_jobs');
    return local ? JSON.parse(local) : [];
  });

  const [notes, setNotes] = useState(() => {
    const local = localStorage.getItem('naukri_job_notes');
    return local ? JSON.parse(local) : {};
  });

  const [darkMode, setDarkMode] = useState(() => {
    const local = localStorage.getItem('naukri_dark_mode');
    return local === 'true';
  });

  // State hooks for controls and searches
  const [searchQuery, setSearchQuery] = useState('');
  const [currentFilter, setCurrentFilter] = useState('Sab Kuch');
  const [subFilters, setSubFilters] = useState([]); // multi-select sub-filters: "Fresher", "Intern", "Senior"
  const [sortBy, setSortBy] = useState('Naya Pehle');
  const [activeTab, setActiveTab] = useState('Sare Jobs'); // "Sare Jobs" or "Rakhe Hue"

  // 1. Fetch latest "Who is hiring" story comments
  useEffect(() => {
    setLoading(true);
    fetch('https://hn.algolia.com/api/v1/search?tags=story,author_whoishiring&query=Who+is+hiring&hitsPerPage=1')
      .then((res) => res.json())
      .then((storyData) => {
        const latestStory = storyData.hits && storyData.hits[0];
        if (!latestStory) {
          throw new Error('Latest Who is Hiring story not found');
        }
        
        const storyId = latestStory.objectID;
        return fetch(`https://hn.algolia.com/api/v1/search?tags=comment,story_${storyId}&hitsPerPage=100`);
      })
      .then((res) => res.json())
      .then((commentData) => {
        const hits = commentData.hits || [];
        
        const parsedJobs = hits
          .filter((hit) => hit.comment_text)
          .map((hit, index) => {
            const rawHtml = hit.comment_text;
            
            // grab company | role | location from first paragraph
            const firstParagraph = rawHtml.split(/<p>/i)[0] || '';
            const headerText = decodeHTML(firstParagraph.replace(/<[^>]*>/g, '')).trim();
            
            const parts = headerText.split(/\s*\|\s*|\s*-\s*|\s*;\s*/);
            
            let company = 'HN Poster';
            let role = 'Software Engineer';
            let location = 'Remote / Onsite';
            
            if (parts.length >= 3) {
              company = parts[0].trim();
              role = parts[1].trim();
              location = parts.slice(2).join(' | ').trim();
            } else if (parts.length === 2) {
              company = parts[0].trim();
              role = parts[1].trim();
            } else {
              company = hit.author || 'HN Poster';
              role = headerText.substring(0, 60) + (headerText.length > 60 ? '...' : '');
            }

            const plainTextDesc = decodeHTML(rawHtml.replace(/<[^>]*>/g, ' '))
              .replace(/\s+/g, ' ')
              .trim();
              
            const description = plainTextDesc.length > 140 
              ? plainTextDesc.substring(0, 137) + '...' 
              : plainTextDesc;

            // Generate some tags based on the parsed role text
            const tags = [];
            const lowercaseRole = role.toLowerCase();
            const lowercaseLoc = location.toLowerCase();

            if (/remote|ghar/i.test(lowercaseLoc) || /remote/i.test(lowercaseRole)) tags.push('Remote');
            if (/frontend|react|web|ui/i.test(lowercaseRole)) tags.push('Frontend');
            if (/backend|node|python|go/i.test(lowercaseRole)) tags.push('Backend');
            if (/fullstack|full-stack/i.test(lowercaseRole)) tags.push('Fullstack');
            if (/intern|internship/i.test(lowercaseRole)) tags.push('Intern');
            if (/senior|lead|staff|principal/i.test(lowercaseRole)) tags.push('Senior');
            if (/junior|fresher|entry|associate|graduate/i.test(lowercaseRole)) tags.push('Fresher');

            return {
              id: hit.objectID || String(Math.random()),
              company,
              role,
              location,
              description,
              tags,
              url: `https://news.ycombinator.com/item?id=${hit.objectID}`,
              index // preserve original order for sorting
            };
          });

        // Add standard fake featured job to the top as a joke (Human touch #3)
        const fakeFeaturedJob = {
          id: 'mock-featured-joke',
          company: 'Dream Company',
          role: 'Banned: Pradeep',
          location: 'Internet',
          description: 'This is a joke featured position. Pradeep is banned for being too good at pair programming.',
          tags: ['Featured', 'Banned', 'Joke'],
          url: 'https://news.ycombinator.com/item?id=joke',
          index: -1
        };

        setJobs([fakeFeaturedJob, ...parsedJobs]);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching jobs:', err);
        setLoading(false);
      });
  }, []);

  // 2. Set up dark mode variables toggling on body
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    localStorage.setItem('naukri_dark_mode', String(darkMode));
  }, [darkMode]);

  // 3. Save bookmark handlers
  const toggleSaveJob = (job) => {
    let updated;
    if (savedJobs.some((j) => j.id === job.id)) {
      updated = savedJobs.filter((j) => j.id !== job.id);
    } else {
      updated = [...savedJobs, job];
    }
    setSavedJobs(updated);
    localStorage.setItem('naukri_saved_jobs_v2', JSON.stringify(updated));
  };

  // 4. Handle Applied jobs logic
  const toggleApplied = (jobId) => {
    let updated;
    if (appliedJobs.includes(jobId)) {
      updated = appliedJobs.filter((id) => id !== jobId);
    } else {
      updated = [...appliedJobs, jobId];
    }
    setAppliedJobs(updated);
    localStorage.setItem('naukri_applied_jobs', JSON.stringify(updated));
  };

  // 5. Update local note comments instantly
  const handleNoteChange = (jobId, noteText) => {
    const updatedNotes = { ...notes, [jobId]: noteText };
    setNotes(updatedNotes);
    localStorage.setItem('naukri_job_notes', JSON.stringify(updatedNotes));
  };

  // 6. Copy link handler
  const copyLinkToClipboard = (url) => {
    navigator.clipboard.writeText(url)
      .then(() => {
        alert('Link Copied to Clipboard!');
      })
      .catch((err) => {
        console.error('Error copying link:', err);
      });
  };

  // 7. Export saved items as standard .txt file
  const downloadNotesAsTxt = () => {
    if (savedJobs.length === 0) {
      alert('Exporter ke liye pehle saved jobs hona zaroori hai.');
      return;
    }

    let fileContent = 'NAUKRIDEKHO - MY SAVED JOBS & NOTES\n';
    fileContent += '=================================\n\n';

    savedJobs.forEach((job, index) => {
      const jobNote = notes[job.id] || '';
      fileContent += `${index + 1}. Company: ${job.company}\n`;
      fileContent += `   Role: ${job.role}\n`;
      fileContent += `   Location: ${job.location}\n`;
      fileContent += `   Link: ${job.url}\n`;
      fileContent += `   My Notes: ${jobNote || 'No notes added'}\n`;
      fileContent += '---------------------------------\n\n';
    });

    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const element = document.createElement('a');
    element.href = URL.createObjectURL(blob);
    element.download = 'NaukriDekho_Saved_Jobs.txt';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // 8. Toggling multi-select sub-filters (Fresher, Intern, Senior)
  const toggleSubFilter = (pillName) => {
    if (subFilters.includes(pillName)) {
      setSubFilters(subFilters.filter((f) => f !== pillName));
    } else {
      setSubFilters([...subFilters, pillName]);
    }
  };

  // 9. Apply search, sorting, filter arrays
  const getFilteredAndSortedJobs = () => {
    const baseList = activeTab === 'Sare Jobs' ? jobs : savedJobs;

    // Search query match
    let filtered = baseList.filter((job) => {
      const q = searchQuery.toLowerCase();
      return (
        job.company.toLowerCase().includes(q) ||
        job.role.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q)
      );
    });

    // Primary filter match
    filtered = filtered.filter((job) => {
      if (currentFilter === 'Sab Kuch') return true;
      if (currentFilter === 'Ghar Se') return job.tags.includes('Remote');
      return job.tags.includes(currentFilter);
    });

    // Multi-select sub-filters match
    if (subFilters.length > 0) {
      filtered = filtered.filter((job) => {
        return subFilters.every((sf) => job.tags.includes(sf));
      });
    }

    // Sort options
    filtered.sort((a, b) => {
      if (sortBy === 'Naya Pehle') {
        return a.index - b.index; // index preserved in original API parse
      } else {
        return b.index - a.index;
      }
    });

    return filtered;
  };

  const filteredJobs = getFilteredAndSortedJobs();

  return (
    <div>
      <header>
        <div className="header-inner">
          <h1>NaukriDekho</h1>
          <div className="header-actions">
            <button 
              className="mode-toggle"
              onClick={() => setDarkMode(!darkMode)}
            >
              {darkMode ? '☀️ Din' : '🌙 Raat'}
            </button>
            <div className="nav-tabs">
              <button 
                className={`tab-btn ${activeTab === 'Sare Jobs' ? 'active' : ''}`}
                onClick={() => setActiveTab('Sare Jobs')}
              >
                Sare Jobs
              </button>
              <button 
                className={`tab-btn ${activeTab === 'Rakhe Hue' ? 'active' : ''}`}
                onClick={() => setActiveTab('Rakhe Hue')}
              >
                Rakhe Hue
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="container">
        {/* Real-time search bar */}
        <div className="search-container">
          <input
            type="text"
            className="search-input"
            placeholder="Kaam dhundo..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filters and sorting panel */}
        <div className="controls-panel">
          <div className="filters-row">
            <div className="pills-group">
              {['Ghar Se', 'Frontend', 'Backend', 'Fullstack', 'Sab Kuch'].map((pill) => (
                <button
                  key={pill}
                  className={`filter-pill ${currentFilter === pill ? 'active' : ''}`}
                  onClick={() => setCurrentFilter(pill)}
                >
                  {pill}
                </button>
              ))}
            </div>

            {/* Sort Dropdown */}
            <div>
              <select 
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="Naya Pehle">Naya Pehle</option>
                <option value="Purana Pehle">Purana Pehle</option>
              </select>
            </div>
          </div>

          {/* Sub-filters section (multi-select) */}
          <div className="filters-row" style={{ marginTop: '4px' }}>
            <div className="pills-group" style={{ alignItems: 'center' }}>
              <span className="sub-filters-label">Sub-filters:</span>
              {['Fresher', 'Intern', 'Senior'].map((subPill) => {
                const isActive = subFilters.includes(subPill);
                return (
                  <button
                    key={subPill}
                    className={`filter-pill ${isActive ? 'active' : ''}`}
                    onClick={() => toggleSubFilter(subPill)}
                    style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                  >
                    {isActive ? `${subPill} ✓` : subPill}
                  </button>
                );
              })}
            </div>

            {/* Download/Export Button */}
            {activeTab === 'Rakhe Hue' && savedJobs.length > 0 && (
              <button className="export-btn" onClick={downloadNotesAsTxt}>
                Download .txt
              </button>
            )}
          </div>
        </div>

        {/* Content list or loader */}
        {loading && activeTab === 'Sare Jobs' ? (
          <div className="status-msg">Thoda ruko...</div>
        ) : filteredJobs.length === 0 ? (
          activeTab === 'Rakhe Hue' ? (
            <div className="empty-state">
              <div className="empty-emoji">📭</div>
              <div className="empty-text">Abhi kuch nahi rakha. Pehle Yaad Rakhna!</div>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-emoji">🔍</div>
              <div className="empty-text">Kuch nahi mila, kuch aur search karo</div>
              <button 
                className="empty-action-btn"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentFilter('Sab Kuch');
                  setSubFilters([]);
                }}
              >
                Reset Search & Filters
              </button>
            </div>
          )
        ) : (
          <div className="jobs-list">
            {filteredJobs.map((job, idx) => {
              const isSaved = savedJobs.some((j) => j.id === job.id);
              const isApplied = appliedJobs.includes(job.id);
              const noteVal = notes[job.id] || '';

              // Human touch: slightly offset the padding on one specific element
              const isMisaligned = idx === 1 && job.id !== 'mock-featured-joke';

              return (
                <div 
                  key={job.id} 
                  className={`job-card ${isMisaligned ? 'misaligned-card' : ''}`}
                >
                  <div className="job-card-header">
                    <span className="job-company">{job.company}</span>
                    {job.id === 'mock-featured-joke' && (
                      <span className="job-tag" style={{ backgroundColor: '#fee2e2', color: '#ef4444' }}>
                        JOKE MOCK
                      </span>
                    )}
                  </div>
                  <h3 className="job-role">{job.role}</h3>
                  
                  <div className="job-meta">
                    <span className="job-location">{job.location}</span>
                    {job.tags && job.tags.map((tag) => {
                      // Human Touch #2: Change one specific tag color manually to a different orange
                      const isSpecialTag = tag === 'Featured';
                      return (
                        <span 
                          key={tag} 
                          className={`job-tag ${isSpecialTag ? 'tag-special' : ''}`}
                        >
                          {tag}
                        </span>
                      );
                    })}
                  </div>

                  <p className="job-desc">{job.description}</p>

                  {/* Note textarea box */}
                  <div className="note-container">
                    <textarea
                      className="note-input"
                      placeholder="Apna note likho..."
                      value={noteVal}
                      onChange={(e) => handleNoteChange(job.id, e.target.value)}
                      rows={2}
                    />
                  </div>

                  {/* Card footer options */}
                  <div className="card-actions">
                    <div className="card-actions-left">
                      <button 
                        className={`btn-save ${isSaved ? 'saved' : ''}`}
                        onClick={() => toggleSaveJob(job)}
                      >
                        ❤️ {isSaved ? 'Hatado' : 'Yaad Rakhna'}
                      </button>
                      <button 
                        className={`btn-applied ${isApplied ? 'applied' : ''}`}
                        onClick={() => toggleApplied(job.id)}
                      >
                        {isApplied ? 'Applied kar diya' : 'Applied'}
                      </button>
                    </div>

                    <div className="card-actions-right">
                      <button 
                        className="btn-secondary" 
                        onClick={() => copyLinkToClipboard(job.url)}
                      >
                        Link Copy
                      </button>
                      {job.url && (
                        <a 
                          href={job.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="btn-secondary"
                        >
                          Apply &rarr;
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <footer>made by Pradeep ❤️</footer>
      </div>
    </div>
  );
}
