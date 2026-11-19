(() => {
  'use strict'

  const rating = document.querySelector('#rating')
  const ratingValue = document.querySelector('#rating-value')

  if (rating && ratingValue) {
    rating.addEventListener('input', () => {
      ratingValue.textContent = `${rating.value} / 5`
    })
  }

  document.querySelectorAll('[data-photo-gallery]').forEach(gallery => {
    const galleryTrack = gallery.querySelector('[data-photo-track]')
    const galleryTiles = Array.from(gallery.querySelectorAll('.listing-gallery-tile'))
    const galleryCount = gallery.querySelector('[data-photo-count]')
    const viewer = document.querySelector('[data-photo-viewer]')
    const viewerTrack = viewer.querySelector('[data-viewer-track]')
    const viewerSlides = Array.from(viewer.querySelectorAll('[data-viewer-slide]'))
    const viewerCount = viewer.querySelector('[data-viewer-count]')
    const closeButton = viewer.querySelector('[data-viewer-close]')
    const previousButton = viewer.querySelector('[data-viewer-previous]')
    const nextButton = viewer.querySelector('[data-viewer-next]')
    const mobileGallery = window.matchMedia('(max-width: 768px)')
    const shareButton = gallery.parentElement.querySelector('[data-share-listing]')
    const saveButton = gallery.parentElement.querySelector('[data-save-listing]')
    const actionStatus = gallery.parentElement.querySelector('[data-gallery-action-status]')
    let galleryIndex = 0
    let viewerIndex = 0
    let viewerHistoryEntry = false
    let returnFocus = null
    let previousBodyOverflow = ''

    const updateCounter = (element, index, total) => {
      if (!element) return
      element.textContent = `${index + 1} / ${total}`
      element.setAttribute('aria-label', `Photo ${index + 1} of ${total}`)
    }

    const setTrackPosition = (track, index, animated = true, offset = 0) => {
      track.style.transition = animated ? '' : 'none'
      track.style.transform = `translate3d(calc(-${index * 100}% + ${offset}px), 0, 0)`
    }

    const updateGallery = () => {
      galleryTiles.forEach((tile, index) => {
        tile.setAttribute('aria-hidden', String(mobileGallery.matches && index !== galleryIndex))
      })
      updateCounter(galleryCount, galleryIndex, galleryTiles.length)
    }

    const updateViewer = () => {
      viewerSlides.forEach((slide, index) => {
        slide.setAttribute('aria-hidden', String(index !== viewerIndex))
      })
      updateCounter(viewerCount, viewerIndex, viewerSlides.length)
      setTrackPosition(viewerTrack, viewerIndex)
      if (viewer.open) updatePhotoUrl(viewerIndex, 'replace')
    }

    const updatePhotoUrl = (index, historyMode) => {
      const url = new URL(window.location.href)
      url.searchParams.set('photo', String(index + 1))
      const state = { ...(history.state || {}), photoViewer: viewerHistoryEntry }
      window.history[historyMode === 'push' ? 'pushState' : 'replaceState'](state, '', url)
    }

    const clearPhotoUrl = () => {
      const url = new URL(window.location.href)
      url.searchParams.delete('photo')
      window.history.replaceState(history.state, '', url)
    }

    const moveViewer = direction => {
      viewerIndex = (viewerIndex + direction + viewerSlides.length) % viewerSlides.length
      updateViewer()
    }

    const attachSwipe = (track, slides, getIndex, setIndex, enabled = () => true) => {
      let pointer = null
      let suppressClick = false

      track.addEventListener('pointerdown', event => {
        if (event.button !== 0 || slides.length < 2 || !enabled()) return
        pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false }
      })

      track.addEventListener('pointermove', event => {
        if (!pointer || event.pointerId !== pointer.id) return
        const deltaX = event.clientX - pointer.x
        const deltaY = event.clientY - pointer.y

        if (!pointer.horizontal && Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY) * 1.15) {
          pointer.horizontal = true
          track.setPointerCapture(event.pointerId)
          track.classList.add('is-dragging')
        }

        if (pointer.horizontal) {
          event.preventDefault()
          setTrackPosition(track, getIndex(), false, deltaX)
        }
      })

      const finishPointer = (event, cancelled = false) => {
        if (!pointer || event.pointerId !== pointer.id) return
        if (pointer.horizontal && !cancelled) {
          const distance = pointer.x - event.clientX
          const threshold = Math.max(48, track.clientWidth * 0.14)
          if (Math.abs(distance) >= threshold) {
            setIndex((getIndex() + (distance > 0 ? 1 : -1) + slides.length) % slides.length)
            suppressClick = true
            window.setTimeout(() => { suppressClick = false }, 0)
          }
        }
        pointer = null
        track.classList.remove('is-dragging')
        setTrackPosition(track, getIndex())
      }

      track.addEventListener('pointerup', event => finishPointer(event))
      track.addEventListener('pointercancel', event => finishPointer(event, true))
      track.addEventListener('click', event => {
        if (!suppressClick) return
        event.preventDefault()
        event.stopPropagation()
        suppressClick = false
      }, true)
    }

    const openViewer = (index, opener, fromUrl = false) => {
      if (!viewer.open) {
        returnFocus = opener || document.activeElement
        viewerIndex = (index + viewerSlides.length) % viewerSlides.length
        previousBodyOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        viewer.showModal()
        closeButton.focus()
        if (!fromUrl) {
          viewerHistoryEntry = true
          updatePhotoUrl(viewerIndex, 'push')
        } else {
          viewerHistoryEntry = false
          updatePhotoUrl(viewerIndex, 'replace')
        }
      } else {
        viewerIndex = (index + viewerSlides.length) % viewerSlides.length
      }
      updateViewer()
    }

    const finishClose = fromPopState => {
      viewerHistoryEntry = false
      if (!fromPopState && new URL(window.location.href).searchParams.has('photo')) clearPhotoUrl()
      if (viewer.open) viewer.close()
    }

    const closeViewer = () => {
      const shouldReturnInHistory = viewerHistoryEntry
      viewerHistoryEntry = false
      if (shouldReturnInHistory) window.history.back()
      else if (new URL(window.location.href).searchParams.has('photo')) clearPhotoUrl()
      if (viewer.open) viewer.close()
    }

    if (saveButton) {
      const listingId = saveButton.dataset.saveListing;
      const isAuthenticated = document.body.dataset.authenticated === 'true';
      const setSavedState = saved => {
        saveButton.setAttribute('aria-pressed', String(saved))
        saveButton.querySelector('span').textContent = saved ? 'Saved' : 'Save'
        saveButton.querySelector('i').className = `${saved ? 'fa-solid' : 'fa-regular'} fa-heart`
      }

      // Initial state is set from server-side rendering (userWishlist)
      // No need to read from localStorage anymore

      saveButton.addEventListener('click', async () => {
        if (!isAuthenticated) {
          window.location.assign('/user/login')
          return
        }

        const saved = saveButton.getAttribute('aria-pressed') !== 'true'
        setSavedState(saved)
        
        try {
          const response = await fetch(`/wishlist/favorite`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'Accept': 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            },
            body: `listingId=${listingId}`
          });
          
          const result = response.ok ? await response.json() : null
          if (!result?.success) {
            // Revert on error
            setSavedState(!saved)
            if (actionStatus) actionStatus.textContent = 'Failed to update wishlist. Please try again.'
          } else {
            setSavedState(result.inWishlist)
          }
        } catch (err) {
          setSavedState(!saved)
          if (actionStatus) actionStatus.textContent = 'Failed to update wishlist. Please try again.'
        }
      })
    }

    shareButton?.addEventListener('click', async () => {
      const shareUrl = new URL(window.location.href)
      shareUrl.searchParams.delete('photo')
      const shareData = {
        title: shareButton.dataset.listingTitle,
        text: `View ${shareButton.dataset.listingTitle}`,
        url: shareUrl.toString()
      }
      try {
        if (navigator.share) await navigator.share(shareData)
        else {
          await navigator.clipboard.writeText(shareData.url)
          actionStatus.textContent = 'Listing link copied.'
        }
      } catch (error) {
        if (error.name !== 'AbortError') actionStatus.textContent = 'Unable to share this listing.'
      }
    })

    galleryTiles.forEach((tile, index) => {
      tile.addEventListener('click', () => {
        galleryIndex = index
        updateGallery()
        openViewer(index, tile)
      })
    })

    gallery.querySelector('[data-gallery-open]:not(.listing-gallery-tile)')?.addEventListener('click', event => {
      openViewer(galleryIndex, event.currentTarget)
    })

    if (galleryTiles.length > 1) {
      attachSwipe(galleryTrack, galleryTiles, () => galleryIndex, index => {
        galleryIndex = index
        updateGallery()
      }, () => mobileGallery.matches)

      const updateMobileMode = () => {
        gallery.classList.toggle('is-mobile-gallery', mobileGallery.matches)
        if (mobileGallery.matches) setTrackPosition(galleryTrack, galleryIndex, false)
        else {
          galleryTrack.style.transform = ''
          galleryTrack.style.transition = ''
        }
        updateGallery()
      }
      mobileGallery.addEventListener('change', updateMobileMode)
      updateMobileMode()
    }

    attachSwipe(viewerTrack, viewerSlides, () => viewerIndex, index => {
      viewerIndex = index
      updateViewer()
    })

    galleryTrack.addEventListener('keydown', event => {
      if (!mobileGallery.matches || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
      event.preventDefault()
      galleryIndex = (galleryIndex + (event.key === 'ArrowRight' ? 1 : -1) + galleryTiles.length) % galleryTiles.length
      updateGallery()
      setTrackPosition(galleryTrack, galleryIndex)
    })

    viewer.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        moveViewer(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        moveViewer(1)
      }
    })

    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !viewer.open) return
      event.preventDefault()
      closeViewer()
    }, true)

    previousButton?.addEventListener('click', () => moveViewer(-1))
    nextButton?.addEventListener('click', () => moveViewer(1))
    closeButton.addEventListener('click', closeViewer)
    viewer.addEventListener('cancel', event => {
      event.preventDefault()
      closeViewer()
    })
    viewer.addEventListener('close', () => {
      document.body.style.overflow = previousBodyOverflow
      galleryIndex = viewerIndex
      if (mobileGallery.matches) setTrackPosition(galleryTrack, galleryIndex, false)
      else {
        galleryTrack.style.transform = ''
        galleryTrack.style.transition = ''
      }
      updateGallery()
      returnFocus?.focus?.()
      returnFocus = null
    })
    window.addEventListener('popstate', () => {
      if (viewer.open) finishClose(true)
    })

    const requestedPhoto = Number(new URL(window.location.href).searchParams.get('photo'))
    if (Number.isInteger(requestedPhoto) && requestedPhoto > 0 && requestedPhoto <= viewerSlides.length) {
      openViewer(requestedPhoto - 1, null, true)
    }
  })

  const emailChoice = document.querySelector('[data-email-choice]')
  const emailForm = document.querySelector('#email-signup-form')

  if (emailChoice && emailForm) {
    emailChoice.addEventListener('click', () => {
      emailChoice.setAttribute('aria-expanded', 'true')
      emailChoice.classList.add('is-selected')
      emailForm.classList.add('is-visible')
      emailForm.querySelector('input').focus()
    })
  }

  const passwordToggle = document.querySelector('[data-password-toggle]')
  const passwordInput = document.querySelector('#login-password')

  if (passwordToggle && passwordInput) {
    passwordToggle.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password'
      passwordInput.type = isPassword ? 'text' : 'password'
      passwordToggle.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password')
      passwordToggle.setAttribute('title', isPassword ? 'Hide password' : 'Show password')
      passwordToggle.innerHTML = `<i class="fa-regular fa-eye${isPassword ? '-slash' : ''}" aria-hidden="true"></i>`
    })
  }

  // Fetch all the forms we want to apply custom Bootstrap validation styles to
  const forms = document.querySelectorAll('.needs-validation')

  // Loop over them and prevent submission
  Array.from(forms).forEach(form => {
    form.addEventListener('submit', event => {
      if (!form.checkValidity()) {
        event.preventDefault()
        event.stopPropagation()
      }

      form.classList.add('was-validated')
    }, false)
  })

  // ============================================
  // Navbar: Mobile Menu
  // ============================================

  const mobileToggle = document.querySelector('[data-mobile-toggle]')
  const mobileMenu = document.querySelector('[data-mobile-menu]')
  const mobileClose = document.querySelector('[data-mobile-close]')
  const mobileBackdrop = document.querySelector('[data-mobile-backdrop]')

  const openMobileMenu = () => {
    if (!mobileMenu) return
    mobileMenu.hidden = false
    mobileToggle?.setAttribute('aria-expanded', 'true')
    document.body.style.overflow = 'hidden'
    mobileClose?.focus()
  }

  const closeMobileMenu = () => {
    if (!mobileMenu) return
    mobileMenu.hidden = true
    mobileToggle?.setAttribute('aria-expanded', 'false')
    document.body.style.overflow = ''
    mobileToggle?.focus()
  }

  mobileToggle?.addEventListener('click', openMobileMenu)
  mobileClose?.addEventListener('click', closeMobileMenu)
  mobileBackdrop?.addEventListener('click', closeMobileMenu)

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileMenu && !mobileMenu.hidden) {
      closeMobileMenu()
    }
  })

  // ============================================
  // Navbar: Profile Dropdown
  // ============================================

  const profileToggle = document.querySelector('[data-profile-toggle]')
  const profileDropdown = document.querySelector('[data-profile-dropdown]')

  const openProfile = () => {
    if (!profileDropdown) return
    profileDropdown.hidden = false
    profileToggle?.setAttribute('aria-expanded', 'true')
  }

  const closeProfile = () => {
    if (!profileDropdown) return
    profileDropdown.hidden = true
    profileToggle?.setAttribute('aria-expanded', 'false')
  }

  profileToggle?.addEventListener('click', (event) => {
    event.stopPropagation()
    if (profileDropdown?.hidden) {
      openProfile()
    } else {
      closeProfile()
    }
  })

  document.addEventListener('click', (event) => {
    if (profileDropdown && !profileDropdown.hidden) {
      const profileMenu = document.querySelector('[data-profile-menu]')
      if (profileMenu && !profileMenu.contains(event.target)) {
        closeProfile()
      }
    }
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && profileDropdown && !profileDropdown.hidden) {
      closeProfile()
    }
  })

  // ============================================
  // Category Filtering + Integrated Filters
  // ============================================

  const listingsPage = document.querySelector('.home-page, .listings-index-page')
  if (listingsPage) {
    const categoryButtons = listingsPage.querySelectorAll('[data-category-filter]')
    const listingCards = listingsPage.querySelectorAll('[data-listing-card]')
    const emptyState = listingsPage.querySelector('[data-empty-state]')
    const listingCount = listingsPage.querySelector('[data-listing-count]')
    const listingCountLabel = listingsPage.querySelector('[data-listing-count-label]')
    const clearFiltersBtn = listingsPage.querySelector('[data-clear-filters]')
    const emptyClearBtn = listingsPage.querySelector('[data-empty-clear]')
    const searchInput = listingsPage.querySelector('#home-search-input, #listings-search-input')
    const categorySelect = listingsPage.querySelector('#home-category, #listings-category')
    const priceMinInput = listingsPage.querySelector('#home-price-min, #listings-price-min')
    const priceMaxInput = listingsPage.querySelector('#home-price-max, #listings-price-max')
    const taxToggle = listingsPage.querySelector('#home-include-tax, #listings-include-tax')
    const priceError = listingsPage.querySelector('[data-price-error]')

    // Get listings data from the page
    let listingsData = []
    if (listingsPage.dataset.listings) {
      try {
        listingsData = JSON.parse(listingsPage.dataset.listings)
      } catch {
        listingsData = []
      }
    }

    const getFilteredListings = () => {
      const query = (searchInput?.value || '').trim().toLowerCase()
      const category = categorySelect?.value || ''
      const minPrice = priceMinInput?.value || ''
      const maxPrice = priceMaxInput?.value || ''
      const includeTax = taxToggle?.checked || false

      // Validate min <= max
      if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
        if (priceError) priceError.hidden = false
        return null
      } else {
        if (priceError) priceError.hidden = true
      }

      if (typeof SaraiListingFilters !== 'undefined') {
        return SaraiListingFilters.filterListings(listingsData, {
          query,
          category,
          minPrice,
          maxPrice,
          includeTax
        })
      }

      // Fallback filter logic
      return listingsData.filter((listing) => {
        if (category && (listing.category || 'Other') !== category) return false

        const price = listing.price != null ? Number(listing.price) : null
        if (minPrice && (price == null || price < Number(minPrice))) return false
        if (maxPrice && (price == null || price > Number(maxPrice))) return false

        if (query) {
          const searchable = [listing.title, listing.description, listing.location, listing.country]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
          if (!searchable.includes(query)) return false
        }

        return true
      })
    }

    const applyFilters = () => {
      const filtered = getFilteredListings()

      if (filtered === null) {
        // Validation error — don't update UI
        return
      }

      const filteredIds = new Set(filtered.map((l) => l.id))
      let visibleCount = 0

      listingCards.forEach((card) => {
        const cardId = card.dataset.listingId
        const matches = filteredIds.has(cardId)
        card.hidden = !matches
        const cardLink = card.closest('.stay-card-link')
        if (cardLink) cardLink.hidden = !matches
        if (matches) visibleCount++
      })

      if (listingCount) listingCount.textContent = visibleCount
      if (listingCountLabel) listingCountLabel.textContent = visibleCount === 1 ? 'stay' : 'stays'
      if (emptyState) emptyState.hidden = visibleCount > 0

      // Enable/disable clear button
      const hasFilters = searchInput?.value || categorySelect?.value || priceMinInput?.value || priceMaxInput?.value || taxToggle?.checked
      if (clearFiltersBtn) clearFiltersBtn.disabled = !hasFilters
    }

    const clearAllFilters = () => {
      if (searchInput) searchInput.value = ''
      if (categorySelect) categorySelect.value = ''
      if (priceMinInput) priceMinInput.value = ''
      if (priceMaxInput) priceMaxInput.value = ''
      if (taxToggle) {
        taxToggle.checked = false
        taxToggle.setAttribute('aria-checked', 'false')
      }
      if (priceError) priceError.hidden = true

      // Reset category tabs to "All"
      categoryButtons.forEach((btn) => {
        const isAll = btn.dataset.categoryFilter === ''
        btn.classList.toggle('is-active', isAll)
        btn.setAttribute('aria-selected', String(isAll))
      })

      applyFilters()
    }

    // Category tab clicks — sync with dropdown
    categoryButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        categoryButtons.forEach((b) => {
          b.classList.remove('is-active')
          b.setAttribute('aria-selected', 'false')
        })
        btn.classList.add('is-active')
        btn.setAttribute('aria-selected', 'true')

        // Sync dropdown
        if (categorySelect) {
          categorySelect.value = btn.dataset.categoryFilter
        }

        applyFilters()
      })
    })

    // Dropdown change — sync with tabs
    if (categorySelect) {
      categorySelect.addEventListener('change', () => {
        const value = categorySelect.value
        categoryButtons.forEach((btn) => {
          const matches = btn.dataset.categoryFilter === value
          btn.classList.toggle('is-active', matches)
          btn.setAttribute('aria-selected', String(matches))
        })
        applyFilters()
      })
    }

    // Search input
    if (searchInput) {
      searchInput.addEventListener('input', applyFilters)
      searchInput.addEventListener('search', applyFilters)
    }

    // Price inputs
    if (priceMinInput) {
      priceMinInput.addEventListener('input', () => {
        if (priceError) priceError.hidden = true
        applyFilters()
      })
    }
    if (priceMaxInput) {
      priceMaxInput.addEventListener('input', () => {
        if (priceError) priceError.hidden = true
        applyFilters()
      })
    }

    // Tax toggle
    if (taxToggle) {
      taxToggle.addEventListener('change', () => {
        taxToggle.setAttribute('aria-checked', String(taxToggle.checked))
        const taxLabel = document.querySelector('[data-tax-toggle-label]')
        if (taxLabel) {
          taxLabel.textContent = taxToggle.checked ? 'Tax included' : 'Tax excluded'
        }
        applyFilters()
      })
    }

    // Clear filters buttons
    clearFiltersBtn?.addEventListener('click', (event) => {
      event.stopPropagation()
      clearAllFilters()
    })
    emptyClearBtn?.addEventListener('click', (event) => {
      event.stopPropagation()
      clearAllFilters()
    })

    // Hydrate optional URL filter parameters when navigated from landing links
    const urlParams = new URLSearchParams(window.location.search)
    const initialCategory = urlParams.get('category') || ''
    if (initialCategory && categorySelect) {
      const hasOption = Array.from(categorySelect.options).some((opt) => opt.value === initialCategory)
      if (hasOption) {
        categorySelect.value = initialCategory
        categoryButtons.forEach((btn) => {
          const matches = btn.dataset.categoryFilter === initialCategory
          btn.classList.toggle('is-active', matches)
          btn.setAttribute('aria-selected', String(matches))
        })
      }
    }
    if (urlParams.get('filters') === 'open') {
      const filterDetails = listingsPage.querySelector('.home-filter-details, .home-filter-card')
      if (filterDetails) filterDetails.open = true
    }

    // Initial state
    applyFilters()
  }

  // ============================================
  // Favorite / Wishlist Buttons
  // ============================================

  const isAuthenticated = document.body.dataset.authenticated === 'true';

  document.querySelectorAll('[data-fav-btn]').forEach((btn) => {
    btn.addEventListener('click', async (event) => {
      if (document.querySelector('.wishlist-page, .dashboard-page')) return

      event.preventDefault()
      event.stopPropagation()

      const isPressed = btn.getAttribute('aria-pressed') === 'true'
      const card = btn.closest('[data-listing-card]')
      const listingId = card?.dataset.listingId || btn.dataset.listingId
      
      if (!listingId) return

      // Optimistic UI update
      btn.setAttribute('aria-pressed', String(!isPressed))
      const icon = btn.querySelector('i')
      if (icon) {
        icon.className = isPressed ? 'fa-regular fa-heart' : 'fa-solid fa-heart'
      }
      if (btn.querySelector('span')) {
        btn.querySelector('span').textContent = isPressed ? 'Save' : 'Saved'
      }

      if (isAuthenticated) {
        try {
          const response = await fetch(`/wishlist/favorite`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'Accept': 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            },
            body: `listingId=${listingId}`
          })
          
          if (!response.ok) {
            // Revert on error
            btn.setAttribute('aria-pressed', String(isPressed))
            if (icon) {
              icon.className = isPressed ? 'fa-solid fa-heart' : 'fa-regular fa-heart'
            }
            if (btn.querySelector('span')) {
              btn.querySelector('span').textContent = isPressed ? 'Saved' : 'Save'
            }
          }
        } catch (err) {
          // Revert on error
          btn.setAttribute('aria-pressed', String(isPressed))
          if (icon) {
            icon.className = isPressed ? 'fa-solid fa-heart' : 'fa-regular fa-heart'
          }
          if (btn.querySelector('span')) {
            btn.querySelector('span').textContent = isPressed ? 'Saved' : 'Save'
          }
        }
      } else {
        // Fallback to localStorage for non-authenticated users
        try {
          const favorites = JSON.parse(localStorage.getItem('sarai-favorites') || '[]')
          if (isPressed) {
            const index = favorites.indexOf(listingId)
            if (index > -1) favorites.splice(index, 1)
          } else {
            favorites.push(listingId)
          }
          localStorage.setItem('sarai-favorites', JSON.stringify(favorites))
        } catch {
          // localStorage not available
        }
      }
    })
  })

  // Restore favorite states from localStorage (for non-authenticated users)
  if (!isAuthenticated) {
    try {
      const favorites = JSON.parse(localStorage.getItem('sarai-favorites') || '[]')
      document.querySelectorAll('[data-fav-btn]').forEach((btn) => {
        const card = btn.closest('[data-listing-card]')
        const listingId = card?.dataset.listingId || btn.dataset.listingId
        if (listingId && favorites.includes(listingId)) {
          btn.setAttribute('aria-pressed', 'true')
          const icon = btn.querySelector('i')
          if (icon) icon.className = 'fa-solid fa-heart'
          if (btn.querySelector('span')) btn.querySelector('span').textContent = 'Saved'
        }
      })
    } catch {
      // localStorage not available
    }
  }

  // ============================================
  // Booking Form
  // ============================================

  const bookingForm = document.querySelector('[data-booking-form]')
  if (!bookingForm) return

  const checkinInput = bookingForm.querySelector('[data-booking-checkin]')
  const checkoutInput = bookingForm.querySelector('[data-booking-checkout]')
  const guestSelector = bookingForm.querySelector('[data-booking-guest-selector]')
  const guestInput = bookingForm.querySelector('[data-guest-input]')
  const guestCount = bookingForm.querySelector('[data-guest-count]')
  const guestSuffix = bookingForm.querySelector('[data-guest-suffix]')
  const decrementBtn = bookingForm.querySelector('[data-guest-decrement]')
  const incrementBtn = bookingForm.querySelector('[data-guest-increment]')
  const summary = bookingForm.querySelector('[data-booking-summary]')
  const summaryNights = bookingForm.querySelector('[data-summary-nights]')
  const summaryPrice = bookingForm.querySelector('[data-summary-price]')
  const submitBtn = bookingForm.querySelector('[data-booking-submit]')
  const submitText = submitBtn.querySelector('.booking-submit-text')
  const submitSpinner = submitBtn.querySelector('.booking-submit-spinner')

  const MIN_GUESTS = 1
  const MAX_GUESTS = 16
  const listingPrice = Number(bookingForm.closest('.show-listing-content')?.querySelector('.show-listing-price strong')?.textContent.replace(/[^0-9.]/g, '')) || 0
  const taxApplicable = bookingForm.closest('.show-listing-content')?.querySelector('.show-listing-price')?.dataset.taxApplicable === 'true'
  const taxRate = Number(bookingForm.closest('.show-listing-content')?.querySelector('.show-listing-price')?.dataset.taxRate) || 0

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const formatDate = (date) => {
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  const getDates = () => {
    const checkin = checkinInput.value ? new Date(checkinInput.value) : null
    const checkout = checkoutInput.value ? new Date(checkoutInput.value) : null
    return { checkin, checkout }
  }

  const showError = (input, message) => {
    const errorEl = bookingForm.querySelector(`[data-error-for="${input === checkinInput ? 'checkIn' : input === checkoutInput ? 'checkOut' : 'guests'}"]`)
    if (errorEl) {
      errorEl.textContent = message
    }
    if (input) {
      input.setAttribute('aria-invalid', 'true')
    }
  }

  const clearError = (input) => {
    const errorEl = bookingForm.querySelector(`[data-error-for="${input === checkinInput ? 'checkIn' : input === checkoutInput ? 'checkOut' : 'guests'}"]`)
    if (errorEl) {
      errorEl.textContent = ''
    }
    if (input) {
      input.removeAttribute('aria-invalid')
    }
  }

  const validateDates = () => {
    const { checkin, checkout } = getDates()
    let valid = true

    if (!checkinInput.value) {
      showError(checkinInput, 'Please select a check-in date.')
      valid = false
    } else if (checkin < today) {
      showError(checkinInput, 'Check-in date cannot be in the past.')
      valid = false
    } else {
      clearError(checkinInput)
    }

    if (!checkoutInput.value) {
      showError(checkoutInput, 'Please select a check-out date.')
      valid = false
    } else if (checkin && checkout <= checkin) {
      showError(checkoutInput, 'Check-out must be after check-in.')
      valid = false
    } else {
      clearError(checkoutInput)
    }

    return valid
  }

  const updateSummary = () => {
    const { checkin, checkout } = getDates()
    if (!checkin || !checkout || checkout <= checkin) {
      summary.hidden = true
      return
    }

    const nights = Math.round((checkout - checkin) / (1000 * 60 * 60 * 24))
    const base = listingPrice * nights
    const tax = taxApplicable ? base * (taxRate / 100) : 0
    const total = Math.round((base + tax) * 100) / 100

    summaryNights.textContent = `${nights} night${nights === 1 ? '' : 's'}`
    summaryPrice.textContent = `₹ ${total.toLocaleString('en-IN')}`
    summary.hidden = false
  }

  const updateGuestUI = () => {
    const count = Number(guestInput.value)
    guestCount.textContent = count
    guestSuffix.textContent = count === 1 ? ' Guest' : ' Guests'
    decrementBtn.disabled = count <= MIN_GUESTS
    incrementBtn.disabled = count >= MAX_GUESTS
  }

  // Guest selector
  if (decrementBtn && incrementBtn && guestInput) {
    decrementBtn.addEventListener('click', () => {
      const current = Number(guestInput.value)
      if (current > MIN_GUESTS) {
        guestInput.value = current - 1
        updateGuestUI()
        clearError(null)
        const guestsError = bookingForm.querySelector('[data-error-for="guests"]')
        if (guestsError) guestsError.textContent = ''
      }
    })

    incrementBtn.addEventListener('click', () => {
      const current = Number(guestInput.value)
      if (current < MAX_GUESTS) {
        guestInput.value = current + 1
        updateGuestUI()
        clearError(null)
        const guestsError = bookingForm.querySelector('[data-error-for="guests"]')
        if (guestsError) guestsError.textContent = ''
      }
    })

    updateGuestUI()
  }

  // Check-in date
  if (checkinInput) {
    checkinInput.addEventListener('change', () => {
      const { checkin } = getDates()

      if (checkin && checkin < today) {
        showError(checkinInput, 'Check-in date cannot be in the past.')
        checkinInput.value = ''
        return
      }

      clearError(checkinInput)

      // Auto-set checkout min to day after checkin
      if (checkin) {
        const nextDay = new Date(checkin)
        nextDay.setDate(nextDay.getDate() + 1)
        checkoutInput.min = nextDay.toISOString().split('T')[0]

        // If checkout is now invalid, clear it and focus
        if (checkoutInput.value) {
          const { checkout } = getDates()
          if (checkout && checkout <= checkin) {
            checkoutInput.value = ''
            showError(checkoutInput, 'Please select a new check-out date.')
          }
        }

        // Guide user to checkout
        checkoutInput.focus()
      }

      updateSummary()
    })
  }

  // Check-out date
  if (checkoutInput) {
    checkoutInput.addEventListener('change', () => {
      const { checkin, checkout } = getDates()

      if (checkin && checkout && checkout <= checkin) {
        showError(checkoutInput, 'Check-out must be after check-in.')
        checkoutInput.value = ''
        return
      }

      clearError(checkoutInput)
      updateSummary()
    })
  }

  // Form submission
  bookingForm.addEventListener('submit', (event) => {
    const datesValid = validateDates()
    const guests = Number(guestInput.value)
    const guestsValid = guests >= MIN_GUESTS && guests <= MAX_GUESTS

    if (!guestsValid) {
      const guestsError = bookingForm.querySelector('[data-error-for="guests"]')
      if (guestsError) {
        guestsError.textContent = `Guests must be between ${MIN_GUESTS} and ${MAX_GUESTS}.`
      }
    }

    if (!datesValid || !guestsValid) {
      event.preventDefault()
      event.stopPropagation()

      // Focus first invalid field
      if (!checkinInput.value || checkinInput.getAttribute('aria-invalid') === 'true') {
        checkinInput.focus()
      } else if (!checkoutInput.value || checkoutInput.getAttribute('aria-invalid') === 'true') {
        checkoutInput.focus()
      }
      return
    }

    // Show loading state
    submitBtn.disabled = true
    submitText.hidden = true
    submitSpinner.hidden = false
    submitBtn.setAttribute('aria-busy', 'true')
  })
})()