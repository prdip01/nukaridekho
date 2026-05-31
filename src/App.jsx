import React, { useState, useEffect } from 'react';

// Decodes common HTML character entities returned from the Hacker News API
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

  // Retrieve saved job lists from localStorage
  const [savedJobs, setSavedJobs] = useState(() => {
    const local = localStorage.getItem('naukri_saved_jobs_v3');
    return local ? JSON.parse(local) : [];
  });

  // Retrieve job application statuses from localStorage
  const [appliedJobs, setAppliedJobs] = useState(() => {
    const local = localStorage.getItem('naukri_applied_jobs');
    return local ? JSON.parse(local) : [];
  });

  // Retrieve personalized notes from localStorage
  const [notes, setNotes] = useState(() => {
    const local = localStorage.getItem('naukri_job_notes');
    return local ? JSON.parse(local) : {};
  });

  // Retrieve selected visual appearance theme from localStorage
  const [darkMode, setDarkMode] = useState(() => {
    const local = localStorage.getItem('naukri_dark_mode');
    return local === 'true';
  });

  // State hooks for visual search, sorting, and tag filters
  const [searchQuery, setSearchQuery] = useState('');
  const [currentFilter, setCurrentFilter] = useState('All');
  const [subFilters, setSubFilters] = useState([]); // multi-select sub-filters: "Entry Level", "Intern", "Senior"
  const [sortBy, setSortBy] = useState('Newest First');
  const [activeTab, setActiveTab] = useState('All Jobs'); // "All Jobs" or "Saved"

  // Fetch standard monthly Who is Hiring comment postings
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
            
            // Extract the first paragraph containing the header information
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

            // Generate search tags matching role and location headers
            const tags = [];
            const lowercaseRole = role.toLowerCase();
            const lowercaseLoc = location.toLowerCase();

            if (/remote/i.test(lowercaseLoc) || /remote/i.test(lowercaseRole)) tags.push('Remote');
            if (/frontend|react|web|ui/i.test(lowercaseRole)) tags.push('Frontend');
            if (/backend|node|python|go/i.test(lowercaseRole)) tags.push('Backend');
            if (/fullstack|full-stack/i.test(lowercaseRole)) tags.push('Fullstack');
            if (/intern|internship/i.test(lowercaseRole)) tags.push('Intern');
            if (/senior|lead|staff|principal/i.test(lowercaseRole)) tags.push('Senior');
            if (/junior|fresher|entry|associate|graduate/i.test(lowercaseRole)) tags.push('Entry Level');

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

  // Update classes on the document body when theme switches
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    localStorage.setItem('naukri_dark_mode', String(darkMode));
  }, [darkMode]);

  // Toggle bookmark lists and save to localStorage
  const toggleSaveJob = (job) => {
    let updated;
    if (savedJobs.some((j) => j.id === job.id)) {
      updated = savedJobs.filter((j) => j.id !== job.id);
    } else {
      updated = [...savedJobs, job];
    }
    setSavedJobs(updated);
    localStorage.setItem('naukri_saved_jobs_v3', JSON.stringify(updated));
  };

  // Toggle applied checkboxes and save to localStorage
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

  // Capture user notes on textareas and save instantly
  const handleNoteChange = (jobId, noteText) => {
    const updatedNotes = { ...notes, [jobId]: noteText };
    setNotes(updatedNotes);
    localStorage.setItem('naukri_job_notes', JSON.stringify(updatedNotes));
  };

  // Helper method copying the YC link to standard clipboard
  const copyLinkToClipboard = (url) => {
    navigator.clipboard.writeText(url)
      .then(() => {
        alert('Link Copied to Clipboard!');
      })
      .catch((err) => {
        console.error('Error copying link:', err);
      });
  };

  // Exports bookmarked items as a downloadable .txt file
  const downloadNotesAsTxt = () => {
    if (savedJobs.length === 0) {
      alert('You need saved jobs first to use export features.');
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

  // Toggle multi-select tags inside sub-filters
  const toggleSubFilter = (pillName) => {
    if (subFilters.includes(pillName)) {
      setSubFilters(subFilters.filter((f) => f !== pillName));
    } else {
      setSubFilters([...subFilters, pillName]);
    }
  };

  // Perform filtering, text querying, and sorting of jobs
  const getFilteredAndSortedJobs = () => {
    const baseList = activeTab === 'All Jobs' ? jobs : savedJobs;

    // Filter by text search query
    let filtered = baseList.filter((job) => {
      const q = searchQuery.toLowerCase();
      return (
        job.company.toLowerCase().includes(q) ||
        job.role.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q)
      );
    });

    // Filter by single-select primary filter
    filtered = filtered.filter((job) => {
      if (currentFilter === 'All') return true;
      return job.tags.includes(currentFilter);
    });

    // Filter by multi-select sub-filters
    if (subFilters.length > 0) {
      filtered = filtered.filter((job) => {
        return subFilters.every((sf) => job.tags.includes(sf));
      });
    }

    // Sort order mapping
    filtered.sort((a, b) => {
      if (sortBy === 'Newest First') {
        return a.index - b.index;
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
              {darkMode ? '☀️ Light' : '🌙 Dark'}
            </button>
            <div className="nav-tabs">
              <button 
                className={`tab-btn ${activeTab === 'All Jobs' ? 'active' : ''}`}
                onClick={() => setActiveTab('All Jobs')}
              >
                All Jobs
              </button>
              <button 
                className={`tab-btn ${activeTab === 'Saved' ? 'active' : ''}`}
                onClick={() => setActiveTab('Saved')}
              >
                Saved
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="container">
        {/* Visual search input box */}
        <div className="search-container">
          <input
            type="text"
            className="search-input"
            placeholder="Search jobs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Filter and control layout panels */}
        <div className="controls-panel">
          <div className="filters-row">
            <div className="pills-group">
              {['Remote', 'Frontend', 'Backend', 'Fullstack', 'All'].map((pill) => (
                <button
                  key={pill}
                  className={`filter-pill ${currentFilter === pill ? 'active' : ''}`}
                  onClick={() => setCurrentFilter(pill)}
                >
                  {pill}
                </button>
              ))}
            </div>

            {/* Sort selectors */}
            <div>
              <select 
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="Newest First">Newest First</option>
                <option value="Oldest First">Oldest First</option>
              </select>
            </div>
          </div>

          {/* Sub-filters segment */}
          <div className="filters-row" style={{ marginTop: '4px' }}>
            <div className="pills-group" style={{ alignItems: 'center' }}>
              <span className="sub-filters-label">Sub-filters:</span>
              {['Entry Level', 'Intern', 'Senior'].map((subPill) => {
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

            {/* Export and download tools */}
            {activeTab === 'Saved' && savedJobs.length > 0 && (
              <button className="export-btn" onClick={downloadNotesAsTxt}>
                Download .txt
              </button>
            )}
          </div>
        </div>

        {/* Dynamic content rendering lists */}
        {loading && activeTab === 'All Jobs' ? (
          <div className="status-msg">Loading...</div>
        ) : filteredJobs.length === 0 ? (
          activeTab === 'Saved' ? (
            <div className="empty-state">
              <div className="empty-emoji">📭</div>
              <div className="empty-text">Nothing saved yet. Bookmark some first!</div>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-emoji">🔍</div>
              <div className="empty-text">No jobs found, try another search</div>
              <button 
                className="empty-action-btn"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentFilter('All');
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

                  {/* Personal note input box */}
                  <div className="note-container">
                    <textarea
                      className="note-input"
                      placeholder="Add a note..."
                      value={noteVal}
                      onChange={(e) => handleNoteChange(job.id, e.target.value)}
                      rows={2}
                    />
                  </div>

                  {/* Operational actions footer */}
                  <div className="card-actions">
                    <div className="card-actions-left">
                      <button 
                        className={`btn-save ${isSaved ? 'saved' : ''}`}
                        onClick={() => toggleSaveJob(job)}
                      >
                        ❤️ {isSaved ? 'Remove' : 'Save'}
                      </button>
                      <button 
                        className={`btn-applied ${isApplied ? 'applied' : ''}`}
                        onClick={() => toggleApplied(job.id)}
                      >
                        {isApplied ? 'Applied' : 'Applied'}
                      </button>
                    </div>

                    <div className="card-actions-right">
                      <button 
                        className="btn-secondary" 
                        onClick={() => copyLinkToClipboard(job.url)}
                      >
                        Copy Link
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
