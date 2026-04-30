class APSContentNavigator {
    constructor() {
        this.currentPath = [];
        this.currentData = null;
        this.selectedRepresentation = null;
        this.viewerReady = false;
        
        this.hubId = null;
        this.contentId = null;
        this.revisionId = null;
        
        this.contentList = document.getElementById('contentList');
        this.breadcrumb = document.getElementById('breadcrumb');
        this.errorContainer = document.getElementById('errorContainer');
        this.viewBtn = document.getElementById('viewBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.viewerStatus = document.getElementById('viewerStatus');
        
        this.viewBtn.addEventListener('click', () => this.viewModel());
        this.downloadBtn.addEventListener('click', () => this.downloadRepresentation());
        
        this.icons = {
            hub: '🏢',
            collection: '📦',
            content: '📄',
            revision: '🔄',
            representation: '🎨'
        };
    }

    async init() {
        try {
            await this.loadHubs();
            
            viewerManager.initialize().then(() => {
                this.viewerReady = true;
                console.log('Viewer ready');
            }).catch((error) => {
                console.error('Viewer initialization failed:', error);
                this.showError('Viewer initialization failed. View functionality will be limited.');
            });
        } catch (error) {
            console.error('Initialization error:', error);
            this.showError('Failed to load application: ' + error.message);
        }
    }

    async loadHubs() {
        try {
            this.showLoading('Loading hubs...');
            const response = await fetch('/api/hubs');
            
            if (response.status === 401) {
                window.location.href = '/login.html';
                return;
            }
            
            if (!response.ok) {
                throw new Error('Failed to load hubs');
            }
            
            const data = await response.json();
            console.log('Hubs response:', data);
            console.log('Hubs data array:', data.data);
            
            this.currentPath = [{ type: 'hubs', name: 'Hubs' }];
            this.currentData = data.data || data.results || [];
            
            console.log('Current data to render:', this.currentData);
            
            this.renderContent(this.currentData, 'hub');
            this.updateBreadcrumb();
            this.hideLoading();
        } catch (error) {
            console.error('Load hubs error:', error);
            this.showError('Error loading hubs: ' + error.message);
        }
    }

    async loadCollections(hubId, hubName) {
        try {
            this.showLoading('Loading collections...');
            this.hubId = hubId;
            console.log('Loading collections for hub:', hubId, 'hubName:', hubName);
            const url = `/api/hubs/${encodeURIComponent(hubId)}/collections`;
            console.log('Fetching URL:', url);
            const response = await fetch(url);
            
            console.log('Collections response status:', response.status);
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Collections error response:', errorText);
                throw new Error('Failed to load collections');
            }
            
            const data = await response.json();
            console.log('Collections response:', data);
            console.log('Collections data array:', data.data);
            
            // Log each collection's name
            if (data.data) {
                data.data.forEach((col, idx) => {
                    console.log(`Collection ${idx}:`, {
                        id: col.id,
                        name: col.attributes?.name,
                        displayName: col.attributes?.displayName,
                        attributes: col.attributes
                    });
                });
            }
            
            this.currentPath = [
                { type: 'hubs', name: 'Hubs' },
                { type: 'hub', name: hubName, id: hubId }
            ];
            this.currentData = data.data || data.results || [];
            
            console.log('Collections to render:', this.currentData);
            
            this.renderContent(this.currentData, 'collection');
            this.updateBreadcrumb();
            this.hideLoading();
        } catch (error) {
            console.error('Load collections error:', error);
            this.showError('Error loading collections: ' + error.message);
        }
    }

    async loadContents(hubId, hubName) {
        try {
            this.showLoading('Loading contents...');
            this.hubId = hubId;
            console.log('Loading contents for hub:', hubId);
            const url = `/api/hubs/${encodeURIComponent(hubId)}/contents`;
            console.log('Fetching contents URL:', url);
            const response = await fetch(url);
            
            console.log('Contents response status:', response.status);
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Contents error response:', errorText);
                throw new Error('Failed to load contents');
            }
            
            const data = await response.json();
            console.log('Contents response:', data);
            console.log('Contents data array:', data.data);
            console.log('Contents results:', data.results);
            console.log('Contents items:', data.items);
            console.log('Full response keys:', Object.keys(data));
            
            this.currentPath = [
                { type: 'hubs', name: 'Hubs' },
                { type: 'hub', name: hubName, id: hubId }
            ];
            
            // Try multiple possible data locations
            this.currentData = data.data || data.results || data.items || data.contents || [];
            
            console.log('Contents to render:', this.currentData);
            console.log('Contents count:', this.currentData.length);
            
            this.renderContent(this.currentData, 'content');
            this.updateBreadcrumb();
            this.hideLoading();
        } catch (error) {
            console.error('Load contents error:', error);
            this.showError('Error loading contents: ' + error.message);
        }
    }

    async loadRevisions(contentId, contentName) {
        try {
            this.showLoading('Loading revisions...');
            this.contentId = contentId;
            console.log('Loading revisions for content:', contentId, 'in hub:', this.hubId);
            const url = `/api/hubs/${encodeURIComponent(this.hubId)}/contents/${encodeURIComponent(contentId)}/revisions`;
            console.log('Fetching revisions URL:', url);
            const response = await fetch(url);
            
            console.log('Revisions response status:', response.status);
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Revisions error response:', errorText);
                throw new Error('Failed to load revisions');
            }
            
            const data = await response.json();
            console.log('Revisions response:', data);
            console.log('Revisions data array:', data.data);
            
            this.currentPath.push({ type: 'revisions', name: contentName, id: contentId });
            this.currentData = data.data || data.results || [];
            
            console.log('Revisions to render:', this.currentData);
            
            this.renderContent(this.currentData, 'revision');
            this.updateBreadcrumb();
            this.hideLoading();
        } catch (error) {
            console.error('Load revisions error:', error);
            this.showError('Error loading revisions: ' + error.message);
        }
    }

    async loadRepresentations(revisionId, revisionName) {
        try {
            this.showLoading('Loading representations...');
            this.revisionId = revisionId;
            const response = await fetch(`/api/hubs/${encodeURIComponent(this.hubId)}/contents/${encodeURIComponent(this.contentId)}/revisions/${encodeURIComponent(revisionId)}/representations`);
            
            if (!response.ok) {
                throw new Error('Failed to load representations');
            }
            
            const data = await response.json();
            this.currentPath.push({ type: 'representations', name: revisionName, id: revisionId });
            this.currentData = data.data || [];
            
            this.renderContent(this.currentData, 'representation');
            this.updateBreadcrumb();
            this.hideLoading();
        } catch (error) {
            this.showError('Error loading representations: ' + error.message);
        }
    }

    renderContent(items, type) {
        console.log(`renderContent called with type: ${type}, items:`, items);
        this.contentList.innerHTML = '';
        
        if (!items || items.length === 0) {
            console.log(`No items to render for type: ${type}`);
            this.contentList.innerHTML = `
                <li class="empty-state">
                    <div class="empty-state-icon">${this.icons[type] || '📁'}</div>
                    <h3>No Items Found</h3>
                    <p>No ${type}s available in this location</p>
                </li>
            `;
            return;
        }
        
        console.log(`Rendering ${items.length} items of type: ${type}`);

        items.forEach(item => {
            const li = document.createElement('li');
            li.className = 'content-item';
            
            const attributes = item.attributes || {};
            let name = 'Unnamed';
            
            // Different types use different name fields in Content Catalog API
            if (type === 'revision') {
                // Revisions: format as "revision number: X"
                const revisionNumber = attributes.revisionNumber || attributes.version || attributes.number;
                if (revisionNumber) {
                    name = `Revision ${revisionNumber}`;
                } else {
                    name = attributes.fileName || attributes.name || 'Revision';
                }
            } else if (type === 'content' || type === 'representation') {
                // Content/Representations use fileName
                name = attributes.fileName || 
                       attributes.name || 
                       attributes.displayName || 
                       attributes.title ||
                       item.fileName ||
                       item.name;
            } else {
                // Hubs, collections use name or displayName
                name = attributes.name || 
                       attributes.displayName || 
                       attributes.title || 
                       item.name || 
                       item.displayName;
            }
            
            // If no name found, use ID as last resort but log it
            if (!name) {
                console.warn(`No name found for ${type}, using ID. Attributes:`, attributes);
                name = item.id || 'Unnamed';
            }
            
            console.log(`Item ${type} name: "${name}" (ID: ${item.id})`);
            
            const metadata = this.getMetadata(attributes, type);
            
            li.innerHTML = `
                <div class="content-item-header">
                    <span class="content-item-icon">${this.icons[type] || '📁'}</span>
                    <span class="content-item-title">${this.escapeHtml(name)}</span>
                </div>
                ${metadata ? `<div class="content-item-meta">${metadata}</div>` : ''}
                ${type === 'representation' ? this.renderRepresentationActions(item) : ''}
            `;
            
            if (type !== 'representation') {
                li.addEventListener('click', () => this.handleItemClick(item, type, name));
            } else {
                li.addEventListener('click', (e) => {
                    if (!e.target.closest('button')) {
                        this.selectRepresentation(item, name);
                    }
                });
            }
            
            this.contentList.appendChild(li);
        });
    }

    renderRepresentationActions(item) {
        return `
            <div class="representation-actions">
                <button class="btn btn-secondary" onclick="window.apsNavigator.selectAndView('${item.id}', event)">
                    👁️ View
                </button>
                <button class="btn btn-success" onclick="window.apsNavigator.selectAndDownload('${item.id}', event)">
                    ⬇️ Download
                </button>
            </div>
        `;
    }

    getMetadata(attributes, type) {
        const parts = [];
        
        if (attributes.extension) {
            parts.push(`Type: ${attributes.extension.toUpperCase()}`);
        }
        
        if (attributes.role) {
            parts.push(`Role: ${attributes.role}`);
        }
        
        if (attributes.status) {
            parts.push(`Status: ${attributes.status}`);
        }
        
        if (attributes.createdDate) {
            parts.push(`Created: ${new Date(attributes.createdDate).toLocaleDateString()}`);
        }
        
        return parts.join(' • ');
    }

    handleItemClick(item, type, name) {
        const id = item.id;
        console.log(`handleItemClick - type: ${type}, id: ${id}, name: ${name}`);
        console.log('  - item:', item);
        console.log('  - hubId:', this.hubId);
        console.log('  - contentId:', this.contentId);
        
        switch (type) {
            case 'hub':
                console.log('Loading collections for hub:', id);
                this.loadCollections(id, name);
                break;
            case 'collection':
                console.log('Loading contents for hub:', this.hubId);
                this.loadContents(this.hubId, name);
                break;
            case 'content':
                console.log('Loading revisions for content:', id);
                this.loadRevisions(id, name);
                break;
            case 'revision':
                console.log('Loading representations for revision:', id);
                this.loadRepresentations(id, name);
                break;
        }
    }

    selectRepresentation(item, name) {
        this.selectedRepresentation = item;
        
        const hasViewableUrn = item.relationships?.derivatives?.data?.id;
        
        this.viewBtn.disabled = !hasViewableUrn;
        this.downloadBtn.disabled = false;
        
        this.showInfo(`Selected: ${name}`);
    }

    async selectAndView(itemId, event) {
        event.stopPropagation();
        const item = this.currentData.find(i => i.id === itemId);
        if (item) {
            this.selectedRepresentation = item;
            await this.viewModel();
        }
    }

    async selectAndDownload(itemId, event) {
        event.stopPropagation();
        const item = this.currentData.find(i => i.id === itemId);
        if (item) {
            this.selectedRepresentation = item;
            await this.downloadRepresentation();
        }
    }

    async viewModel() {
        if (!this.selectedRepresentation) {
            this.showError('No representation selected');
            return;
        }

        try {
            const urn = this.selectedRepresentation.relationships?.derivatives?.data?.id;
            
            if (!urn) {
                this.showError('This representation does not have a viewable derivative');
                return;
            }

            this.showLoading('Loading model in viewer...');
            await viewerManager.loadModel(urn);
            this.hideLoading();
            this.showSuccess('Model loaded successfully');
        } catch (error) {
            this.showError('Failed to load model: ' + error.message);
        }
    }

    async downloadRepresentation() {
        if (!this.selectedRepresentation) {
            this.showError('No representation selected');
            return;
        }

        try {
            this.showLoading('Getting download URL...');
            const response = await fetch(
                `/api/hubs/${encodeURIComponent(this.hubId)}/contents/${encodeURIComponent(this.contentId)}/revisions/${encodeURIComponent(this.revisionId)}/representations/${encodeURIComponent(this.selectedRepresentation.id)}/download`,
                { method: 'POST' }
            );
            
            if (!response.ok) {
                throw new Error('Failed to get download URL');
            }
            
            const data = await response.json();
            
            if (data.url || data.signedUrl) {
                const downloadUrl = data.url || data.signedUrl;
                const link = document.createElement('a');
                link.href = downloadUrl;
                link.download = this.selectedRepresentation.attributes?.name || 'download';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                this.hideLoading();
                this.showSuccess('Download started');
            } else {
                throw new Error('No download URL returned');
            }
        } catch (error) {
            this.showError('Failed to download: ' + error.message);
        }
    }

    updateBreadcrumb() {
        console.log('Updating breadcrumb with path:', this.currentPath);
        this.breadcrumb.innerHTML = '';
        
        this.currentPath.forEach((item, index) => {
            if (index > 0) {
                const separator = document.createElement('span');
                separator.className = 'breadcrumb-separator';
                separator.textContent = '›';
                this.breadcrumb.appendChild(separator);
            }
            
            const crumb = document.createElement('span');
            crumb.className = 'breadcrumb-item';
            crumb.textContent = item.name;
            
            if (index < this.currentPath.length - 1) {
                crumb.addEventListener('click', () => this.navigateToLevel(index));
            } else {
                crumb.classList.add('active');
            }
            
            this.breadcrumb.appendChild(crumb);
        });
    }

    navigateToLevel(level) {
        this.currentPath = this.currentPath.slice(0, level + 1);
        const target = this.currentPath[level];
        
        if (level === 0) {
            this.loadHubs();
        } else {
            switch (target.type) {
                case 'collections':
                    this.loadCollections(target.id, target.name);
                    break;
                case 'contents':
                    this.loadContents(target.id, target.name);
                    break;
                case 'revisions':
                    this.loadRevisions(target.id, target.name);
                    break;
                case 'representations':
                    this.loadRepresentations(target.id, target.name);
                    break;
            }
        }
    }

    showLoading(message = 'Loading...') {
        const viewerContainer = document.getElementById('viewerContainer');
        let overlay = viewerContainer.querySelector('.loading-overlay');
        
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'loading-overlay';
            viewerContainer.appendChild(overlay);
        }
        
        overlay.innerHTML = `
            <div class="loading-spinner"></div>
            <div class="loading-text">${message}</div>
        `;
    }

    hideLoading() {
        const viewerContainer = document.getElementById('viewerContainer');
        const overlay = viewerContainer.querySelector('.loading-overlay');
        if (overlay) {
            overlay.remove();
        }
    }

    showError(message) {
        this.hideLoading();
        this.errorContainer.innerHTML = `
            <div class="error-message">
                <span class="error-icon">⚠️</span>
                <span>${this.escapeHtml(message)}</span>
            </div>
        `;
        
        setTimeout(() => {
            this.errorContainer.innerHTML = '';
        }, 5000);
    }

    showSuccess(message) {
        this.hideLoading();
        this.viewerStatus.innerHTML = `
            <div class="success-message">
                <span>✅</span>
                <span>${this.escapeHtml(message)}</span>
            </div>
        `;
        
        setTimeout(() => {
            this.viewerStatus.innerHTML = '';
        }, 3000);
    }

    showInfo(message) {
        this.viewerStatus.innerHTML = `
            <div class="info-message">
                <span>${this.escapeHtml(message)}</span>
            </div>
        `;
        
        setTimeout(() => {
            this.viewerStatus.innerHTML = '';
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

const apsNavigator = new APSContentNavigator();

document.addEventListener('DOMContentLoaded', () => {
    apsNavigator.init();
});

window.apsNavigator = apsNavigator;
