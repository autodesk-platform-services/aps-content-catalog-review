class ViewerManager {
    constructor() {
        this.viewer = null;
        this.viewerToken = null;
        this.tokenExpiry = null;
        this.currentUrn = null;
    }

    async initialize() {
        try {
            await this.refreshToken();
            
            const options = {
                env: 'AutodeskProduction',
                api: 'derivativeV2',
                getAccessToken: (callback) => {
                    this.getValidToken().then(token => {
                        callback(token, token ? 3600 : 0);
                    });
                }
            };

            Autodesk.Viewing.Initializer(options, () => {
                console.log('Viewer initialized successfully');
            });
        } catch (error) {
            console.error('Failed to initialize viewer:', error);
            throw error;
        }
    }

    async refreshToken() {
        try {
            const response = await fetch('/api/viewer/token');
            if (!response.ok) {
                throw new Error('Failed to get viewer token');
            }
            
            const data = await response.json();
            this.viewerToken = data.access_token;
            this.tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000;
            
            return this.viewerToken;
        } catch (error) {
            console.error('Token refresh failed:', error);
            throw error;
        }
    }

    async getValidToken() {
        if (!this.viewerToken || Date.now() >= this.tokenExpiry) {
            await this.refreshToken();
        }
        return this.viewerToken;
    }

    async loadModel(urn) {
        if (!urn) {
            throw new Error('URN is required to load a model');
        }

        const container = document.getElementById('viewerContainer');
        
        // Clear any preview image or previous content
        container.innerHTML = '';
        
        if (!this.viewer) {
            const config = {
                extensions: ['Autodesk.DocumentBrowser']
            };
            
            this.viewer = new Autodesk.Viewing.GuiViewer3D(container, config);
            
            const startedCode = this.viewer.start();
            if (startedCode > 0) {
                console.error('Failed to create viewer');
                throw new Error('Failed to initialize viewer');
            }

            this.viewer.addEventListener(
                Autodesk.Viewing.GEOMETRY_LOADED_EVENT,
                () => {
                    console.log('Geometry loaded successfully');
                    this.viewer.fitToView();
                }
            );
        }

        this.currentUrn = urn;

        return new Promise((resolve, reject) => {
            const documentId = `urn:${urn}`;
            
            Autodesk.Viewing.Document.load(
                documentId,
                (doc) => {
                    const viewables = doc.getRoot().getDefaultGeometry();
                    if (viewables) {
                        this.viewer.loadDocumentNode(doc, viewables).then(() => {
                            console.log('Model loaded successfully');
                            resolve();
                        }).catch((error) => {
                            console.error('Error loading model:', error);
                            reject(error);
                        });
                    } else {
                        reject(new Error('No viewable geometry found'));
                    }
                },
                (errorCode, errorMsg) => {
                    console.error('Error loading document:', errorCode, errorMsg);
                    reject(new Error(`Failed to load document: ${errorMsg}`));
                }
            );
        });
    }

    unloadModel() {
        if (this.viewer) {
            this.viewer.tearDown();
            this.viewer.finish();
            this.viewer = null;
            this.currentUrn = null;
            
            const container = document.getElementById('viewerContainer');
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🎨</div>
                    <h3>No Model Selected</h3>
                    <p>Navigate through the hierarchy on the left and select a representation to view or download</p>
                </div>
            `;
        }
    }

    setViewerBackground(r, g, b, r2, g2, b2) {
        if (this.viewer) {
            this.viewer.setBackgroundColor(r, g, b, r2, g2, b2);
        }
    }

    fitToView() {
        if (this.viewer) {
            this.viewer.fitToView();
        }
    }

    isolate(dbIds) {
        if (this.viewer) {
            this.viewer.isolate(dbIds);
        }
    }

    showAll() {
        if (this.viewer) {
            this.viewer.showAll();
        }
    }
}

window.viewerManager = new ViewerManager();
