'use strict';

const FormManager = (function () {
    const Tagify = (function () {
        const _instance = {
            select: {},
            selectByQuery: {},
            tagify: {},
            tagifyByQuery: {}
        };

        const utils = {
            findOption(options, value) {
                return Array.from(options).some(opt => parseInt(opt.value) === parseInt(value));
            },
            addSelectOptionFromTagify(e, select) {
                const data = e.detail?.data;
                if (!data || !select) return;

                if (!this.findOption(select.options, data.id)) {
                    const option = new Option(data.name, data.id, false, false);
                    select.appendChild(option);
                }
            },
            removeSelectOptionFromTagify(e, select) {
                const data = e.detail?.data;
                if (!data || !select) return;

                const option = select.querySelector(`option[value="${data.id}"]`);
                if (option) select.removeChild(option);
            },
            transformToModel(tagifyItem) {
                if (!tagifyItem || !tagifyItem.value) return null;

                const isNumeric = !isNaN(tagifyItem.value) && isFinite(tagifyItem.value);

                if (!isNumeric)
                    return tagifyItem.text || tagifyItem.name;

                const model = {
                    Id: Number(tagifyItem.value),
                    Name: tagifyItem.text || tagifyItem.name
                };

                if (tagifyItem.data !== null && tagifyItem.data !== undefined) {
                    model.IsRequired = Boolean(tagifyItem.data);
                }

                return model;
            }
        };

        function getElement(input) {
            const element = document.querySelector(input);
            if (!element) {
                console.warn(`Element ${input} bulunamadı.`);
                return null;
            }
            if (!element.id) {
                element.id = 'tagify-' + Math.random().toString(36).substr(2, 9);
            }
            return element;
        }

        function initTagify(element, config, instanceKey) {
            const instance = new Tagify(element, config);
            _instance[instanceKey][element.id] = instance;
            return instance;
        }

        function getInstance(instanceKey, id) {
            return _instance[instanceKey]?.[id] || null;
        }

        function GetAnyInstanceById(id) {
            for (const key in _instance) {
                if (_instance[key][id]) {
                    return _instance[key][id];
                }
            }
            return null;
        }

        function GetAnyInstanceByName(name) {
            for (const key in _instance) {
                let element = getElement(`[name="${name}"]`);
                let id = element.id;
                if (_instance[key][id]) {
                    return _instance[key][id];
                }
            }
            return null;
        }

        function Refresh(input, newList) {
            const element = getElement(input);
            if (!element) return;

            const id = element.id;
            const instance = GetAnyInstanceById(id);

            if (!instance) {
                console.warn(`Tagify instance bulunamadı: ${input}`);
                return;
            }

            if (typeof instance.removeAllTags === 'function') {
                instance.removeAllTags(); // önceki etiketleri temizle
            }

            instance.input.value = '';
            instance.settings.whitelist = newList;
            instance.settings.dropdown.maxItems = newList.length;
            instance.dropdown.hide();
        }

        function RefreshInstance(instance, newList) {
            if (!instance) return;

            //if (typeof instance.removeAllTags === 'function') {
            //    instance.removeAllTags();
            //}

            instance.input.value = '';
            instance.settings.whitelist = newList;
            instance.settings.dropdown.maxItems = newList.length;
            instance.dropdown.hide();
        }

        function ResetTagify(instance) {
            instance.removeAllTags();
            instance.settings.whitelist = [];
            instance.dropdown.hide();
        }

        function Destroy(input) {
            const element = getElement(input);
            if (!element) return;

            const id = element.id;

            for (const key in _instance) {
                if (_instance[key][id]) {
                    _instance[key][id].destroy();
                    delete _instance[key][id];
                    break;
                }
            }
        }

        function EmptySelect(input, callback) {
            const element = getElement(input);
            if (!element) return;

            let instance = getInstance('select', element.id);
            if (!instance) {
                instance = initTagify(element, {
                    mode: "select",
                    whitelist: [],
                    enforceWhitelist: true,
                    keepInvalidTags: true,
                    tagTextProp: 'text',
                    dropdown: {
                        maxItems: 0,
                        enabled: 0,
                        mapValueTo: 'text',
                        highlightFirst: true,
                        searchKeys: ['text'],
                        itemTemplate: tagData =>
                            `<div class='tagify__dropdown__item' data-value='${tagData.value}' data-required='${tagData.data}'>${tagData.text}</div>`
                    }
                }, 'select');
            }

            if (callback) callback(instance);
        }

        function LoadSelect(input, controller, action, callback) {
            const element = getElement(input);
            if (!element) return callback?.(null);

            const instance = getInstance('select', element.id);
            $.ajax({
                url: `/${controller}/${action}`,
                type: "GET",
                async: false,
                contentType: "application/json",
                dataType: "json",
                success: response => {
                    const whiteList = response.content.map(({ value, text, data }) => ({ value, text, data }));

                    if (!instance) {
                        initTagify(element, {
                            mode: "select",
                            whitelist: whiteList,
                            enforceWhitelist: true,
                            keepInvalidTags: true,
                            tagTextProp: 'text',
                            dropdown: {
                                maxItems: whiteList.length,
                                enabled: 0,
                                mapValueTo: 'text',
                                highlightFirst: true,
                                searchKeys: ['text'],
                                itemTemplate: tagData =>
                                    `<div class='tagify__dropdown__item' data-value='${tagData.value}' data-required='${tagData.data}'>${tagData.text}</div>`
                            }
                        }, 'select');
                    } else {
                        RefreshInstance(instance, whiteList);
                    }

                    const matchedItem = whiteList.find(item => String(item.text) === String(element.value) || String(item.value) === String(element.value));
                    if (matchedItem) {
                        _instance.select[element.id].addTags([matchedItem]);
                    }

                    callback?.(_instance.select[element.id]);
                },
                error: (xhr, status, error) => {
                    console.log(xhr, status, error);
                    callback?.(null);
                }
            });
        }

        function EmptySelectByQuery(input, callback) {
            const element = getElement(input);
            if (!element) return;

            let instance = getInstance('selectByQuery', element.id);
            if (!instance) {
                instance = initTagify(element, {
                    mode: "select",
                    whitelist: [],
                    enforceWhitelist: true,
                    keepInvalidTags: true,
                    tagTextProp: 'text',
                    dropdown: {
                        maxItems: 0,
                        enabled: 0,
                        mapValueTo: 'text',
                        highlightFirst: true,
                        searchKeys: ['text'],
                        itemTemplate: tagData =>
                            `<div class='tagify__dropdown__item' data-value='${tagData.value}' data-required='${tagData.data}'>${tagData.text}</div>`
                    }
                }, 'selectByQuery');
            }

            if (callback) callback(instance);
        }

        function LoadSelectByQuery(input, controller, action, query, callback) {
            const element = getElement(input);
            if (!element) return callback?.(null);

            const instance = getInstance('selectByQuery', element.id);
            const queryString = query ? `?${query}` : '';

            $.ajax({
                url: `/${controller}/${action}${queryString}`,
                type: "GET",
                async: false,
                contentType: "application/json",
                dataType: "json",
                success: response => {
                    const whiteList = response.content.map(({ value, text, data }) => ({ value, text, data }));

                    if (!instance) {
                        initTagify(element, {
                            mode: "select",
                            whitelist: whiteList,
                            enforceWhitelist: true,
                            keepInvalidTags: true,
                            tagTextProp: 'text',
                            dropdown: {
                                maxItems: whiteList.length,
                                enabled: 0,
                                mapValueTo: 'text',
                                highlightFirst: true,
                                searchKeys: ['text'],
                                itemTemplate: tagData =>
                                    `<div class='tagify__dropdown__item' data-value='${tagData.value}' data-required='${tagData.data}'>${tagData.text}</div>`
                            }
                        }, 'selectByQuery');
                    } else {
                        RefreshInstance(instance, whiteList);
                    }

                    const matchedItem = whiteList.find(item => String(item.text) === String(element.value) || String(item.value) === String(element.value));
                    if (matchedItem) {
                        _instance.selectByQuery[element.id].addTags([matchedItem]);
                    }

                    callback?.(_instance.selectByQuery[element.id]);
                },
                error: (xhr, status, error) => {
                    console.log(xhr, status, error);
                    callback?.(null);
                }
            });
        }

        function LoadTagify(input, controller, action, callback) {
            const element = getElement(input);
            if (!element) return;

            const instance = getInstance('tagify', element.id);
            $.ajax({
                url: `/${controller}/${action}`,
                type: "GET",
                async: false,
                contentType: "application/json",
                dataType: "json",
                success: response => {
                    const whiteList = response.content.map(({ id, name }) => ({ value: id, id, name }));

                    if (!instance) {
                        initTagify(element, {
                            whitelist: whiteList,
                            enforceWhitelist: true,
                            keepInvalidTags: true,
                            tagTextProp: 'name',
                            dropdown: {
                                maxItems: whiteList.length,
                                enabled: 0,
                                mapValueTo: 'name',
                                highlightFirst: true,
                                searchKeys: ['name']
                            }
                        }, 'tagify');
                    } else {
                        RefreshInstance(instance, whiteList);
                    }

                    callback?.(_instance.tagify[element.id]);
                },
                error: (xhr, status, error) => {
                    console.log(xhr, status, error);
                    callback?.(null);
                }
            });
        }

        function LoadTagifyByQuery(input, controller, action, query, callback) {
            const element = getElement(input);
            if (!element) return;

            const instance = getInstance('tagifyByQuery', element.id);
            const queryString = query ? `?${query}` : '';

            $.ajax({
                url: `/${controller}/${action}${queryString}`,
                type: "GET",
                async: false,
                contentType: "application/json",
                dataType: "json",
                success: response => {
                    const whiteList = response.content.map(({ id, name }) => ({ value: id, id, name }));

                    if (!instance) {
                        initTagify(element, {
                            whitelist: whiteList,
                            enforceWhitelist: true,
                            keepInvalidTags: true,
                            tagTextProp: 'name',
                            dropdown: {
                                maxItems: whiteList.length,
                                enabled: 0,
                                mapValueTo: 'name',
                                highlightFirst: true,
                                searchKeys: ['name']
                            }
                        }, 'tagifyByQuery');
                    } else {
                        RefreshInstance(instance, whiteList);
                    }

                    callback?.(_instance.tagifyByQuery[element.id]);
                },
                error: (xhr, status, error) => {
                    console.log(xhr, status, error);
                    callback?.(null);
                }
            });
        }

        function LoadSelectByJson(input, action, selectedItem, callback) {
            const select = getElement(input);
            if (!select) return;

            select.innerHTML = '';
            const defaultOption = document.createElement('option');
            defaultOption.value = '';
            defaultOption.textContent = 'Seçiniz..';
            select.appendChild(defaultOption);

            fetch(`/json/${action}.json`)
                .then(response => {
                    if (!response.ok) throw new Error("Ağ hatası: " + response.status);
                    return response.json();
                })
                .then(data => {
                    if (Array.isArray(data.results)) {
                        data.results.forEach(item => {
                            const option = document.createElement("option");
                            option.value = item.id;
                            option.textContent = item.text;
                            if (selectedItem == item.id) {
                                option.selected = true;
                            }
                            select.appendChild(option);
                        });
                    }
                })
                .catch(error => console.error("Select yükleme hatası:", error))
                .finally(() => {
                    if (typeof callback === 'function') callback();
                });
        }

        function AddParseTagifySelectionToForm(form) {
            if (!form) return;

            form.ParseTagifySelection = function (elementName, { id, parameter, data, otherData } = {}) {
                if (!elementName) return null;

                const element = this.querySelector(`[name="${elementName}"]`);
                if (!element) return null;

                const instanceFromSelect = _instance.select[element.id] || _instance.selectByQuery[element.id];
                const instanceFromTags = _instance.tagify[element.id] || _instance.tagifyByQuery[element.id];

                const tagifyInstance = instanceFromSelect || instanceFromTags || element._tagify;
                if (!tagifyInstance) return null;

                const selectedValues = tagifyInstance.value;

                if (!selectedValues || selectedValues.length === 0)
                    return instanceFromSelect ? null : [];

                if (instanceFromSelect) {
                    let model = utils.transformToModel(selectedValues[0]);

                    if (parameter && id !== undefined) {
                        model[parameter] = (String(model.id) === String(id)) ? data : otherData;
                    }

                    return model;

                } else {

                    return selectedValues
                        .map(item => {
                            let model = utils.transformToModel(item);

                            if (parameter && id !== undefined) {
                                const modelId = model.id ?? model.Id;
                                model[parameter] = (String(modelId) === String(id)) ? data : otherData;
                            }
                            return model;
                        })
                        .filter(item => item !== null);
                }
            };

            form.ResetTagify = function (fields) {
                const fieldNames = Array.isArray(fields) ? fields : [fields];

                fieldNames.forEach(name => {
                    const el = this.querySelector(`[name="${name}"]`);
                    if (!el) return;

                    const instance =
                        _instance.tagify[el.id] ||
                        _instance.tagifyByQuery[el.id] ||
                        _instance.select[el.id] ||
                        _instance.selectByQuery[el.id] ||
                        el._tagify;

                    if (instance) {
                        instance.removeAllTags();
                        instance.settings.whitelist = [];
                        instance.dropdown?.hide?.();
                    }
                });
            };

            form.ResetValidationField = function (fields) {
                const fv = FormManager.Validation.instances.get(form); // ya da get(form)

                if (!fv) {
                    console.warn('FormValidation instance bulunamadı.');
                    return;
                }

                const fieldNames = Array.isArray(fields) ? fields : [fields];
                fieldNames.forEach(name => {
                    fv.resetField(name, true);
                });
            };

            form.ResetTagifyAndValidation = function (fields) {
                this.ResetTagify(fields);
                this.ResetValidationField(fields);
            };
        }

        // Public API
        return {
            utils,
            getElement,
            initTagify,
            getInstance,
            GetAnyInstanceById,
            GetAnyInstanceByName,
            ResetTagify,
            Refresh,
            RefreshInstance,
            Destroy,
            EmptySelect,
            EmptySelectByQuery,
            LoadSelect,
            LoadSelectByQuery,
            LoadSelectByJson,
            LoadTagify,
            LoadTagifyByQuery,
            AddParseTagifySelectionToForm
        };
    })();

    const Validation = (function () {
        const instances = new Map();

        return {
            register(formElement, fvInstance) {
                instances.set(formElement, fvInstance);
            },

            resetFormValidation(formElement) {
                formElement.reset();

                const fv = instances.get(formElement);
                if (fv) fv.resetForm(true);

                formElement.querySelectorAll('.fv-plugins-message-container').forEach(c => c.innerHTML = '');
                formElement.querySelectorAll('.is-invalid, .is-valid').forEach(el => el.classList.remove('is-invalid', 'is-valid'));
                formElement.querySelectorAll('.fv-plugins-bootstrap5-row-invalid').forEach(row => row.classList.remove('fv-plugins-bootstrap5-row-invalid'));

                formElement.querySelectorAll('input').forEach(input => {
                    if (input.tagify) input.tagify.removeAllTags();
                });

                $(formElement).find('select').each(function () {
                    $(this).val('').trigger('change');
                });
            }
        };
    })();

    function AddGetValueToForm(form) {
        if (!form) return;

        form.GetElement = function (elementName) {
            if (!this || !elementName) return null;
            return this.querySelector(`[name="${elementName}"]`) || null;
        };

        form.GetValue = function (elementName, format = 'id-name') {
            if (!this || !elementName) return null;

            const element = this.querySelector(`[name="${elementName}"]`);
            if (!element) return null;

            if (element.type === 'checkbox') {
                return element.checked;
            }

            return element.value;
        };

        form.SetValue = function (elementName, value) {
            if (!this || !elementName) return;

            const element = this.GetElement(elementName);
            if (!element) return;

            if (element.type === 'checkbox') {
                element.checked = Boolean(value);
            } else if (element.tagName.toLowerCase() === 'select') {
                $(element).val(value).trigger('change');
            } else if (element.tagify) {
                if (Array.isArray(value)) {
                    element.tagify.removeAllTags();
                    element.tagify.addTags(value);
                } else {
                    element.tagify.removeAllTags();
                    element.tagify.addTags(value?.toString());
                }
            } else {
                element.value = value ?? '';
            }
        };

        form.SetEnabled = function (fields = true) {
            const enableElementsInContainer = (container) => {
                container.querySelectorAll('input, tags, select, textarea').forEach(el => {
                    el.disabled = false;
                    el.removeAttribute('disabled');

                    if (el.hasAttribute('tabindex') && el.getAttribute('tabindex') === '-1') {
                        el.setAttribute('tabindex', '0');
                    }

                    if (el._tagify) {
                        el._tagify.setReadonly(false);
                        el._tagify.DOM.scope.removeAttribute('disabled');
                        el._tagify.DOM.scope.setAttribute('tabindex', '0');
                    }
                });
            };

            if (fields === true) {
                enableElementsInContainer(this);
            } else {
                const names = Array.isArray(fields) ? fields : [fields];

                names.forEach(name => {
                    const element = this.querySelector(`[name="${name}"]`);

                    if (element) {
                        element.disabled = false;
                        element.removeAttribute('disabled');

                        if (element.hasAttribute('tabindex') && element.getAttribute('tabindex') === '-1') {
                            element.setAttribute('tabindex', '0');
                        }

                        if (element._tagify) {
                            element._tagify.setReadonly(false);
                            element._tagify.DOM.scope.removeAttribute('disabled');
                            element._tagify.DOM.scope.setAttribute('tabindex', '0');
                        }
                    } else {
                        const container = this.querySelector(`#${name}`) || document.getElementById(name);
                        if (container) {
                            enableElementsInContainer(container);
                        } else {
                            console.warn(`Element veya container bulunamadı: ${name}`);
                        }
                    }
                });
            }
        };

        form.SetDisabled = function (fields = true) {
            const disableElementsInContainer = (container) => {
                container.querySelectorAll('input, tags, select, textarea').forEach(el => {
                    el.disabled = true;
                    el.setAttribute('disabled', 'disabled');

                    if (el.hasAttribute('tabindex')) {
                        el.setAttribute('tabindex', '-1');
                    }

                    if (el._tagify) {
                        el._tagify.setReadonly(true);
                        el._tagify.DOM.scope.setAttribute('disabled', 'disabled');
                        el._tagify.DOM.scope.setAttribute('tabindex', '-1');
                    }
                });
            };

            if (fields === true) {
                disableElementsInContainer(this);
            } else {
                const names = Array.isArray(fields) ? fields : [fields];

                names.forEach(name => {
                    const element = this.querySelector(`[name="${name}"]`);

                    if (element) {
                        element.disabled = true;
                        element.setAttribute('disabled', 'disabled');

                        if (element.hasAttribute('tabindex')) {
                            element.setAttribute('tabindex', '-1');
                        }

                        if (element._tagify) {
                            element._tagify.setReadonly(true);
                            element._tagify.DOM.scope.setAttribute('disabled', 'disabled');
                            element._tagify.DOM.scope.setAttribute('tabindex', '-1');
                        }
                    } else {
                        const container = this.querySelector(`#${name}`) || document.getElementById(name);
                        if (container) {
                            disableElementsInContainer(container);
                        } else {
                            console.warn(`Element veya container bulunamadı: ${name}`);
                        }
                    }
                });
            }
        };
    }

    function InitFormExtensions(form) {
        FormManager.Tagify.AddParseTagifySelectionToForm?.(form);
        AddGetValueToForm(form);
    }

    function InitValidation(formId, rules, plugins, onValidSubmit) {
        return CreateFormValidation({
            formId,
            rules,
            plugins,
            onValidSubmit
        });
    };

    return {
        Tagify,
        Validation,
        AddGetValueToForm,
        InitFormExtensions,
        InitValidation
    };
})();

const PageManager = {
    dataCache: null,
    allowedCommands: ["add", "edit", "delete", "changeStatus", "changeRequired"],
    extraCommandsHandlers: {},

    isAllowedCommand(command) {
        return this.allowedCommands.includes(command);
    },

    FormManager,

    baseConfig: {
        insertFunc: InsertRequest,
        updateFunc: UpdateRequest,
        buildAjaxData: null,
        renderTableHtml: null,
        onModalShow: null,
        onAddModalShow: null,
        onEditModalShow: null,
        onModalHide: null,
        order: [[2, 'asc']],
        getFormData: (form) => ({
            Id: form.querySelector('[name="Id"]')?.value,
            Name: form.querySelector('[name="Name"]')?.value,
            Description: form.querySelector('[name="Description"]')?.value,
            IsActive: form.querySelector('[name="IsActive"]')?.checked
        }),
        columns: [
            { className: 'control', orderable: false, searchable: false, data: null, defaultContent: '', title: '', responsivePriority: 2, targets: 0, visible: true },
            { data: 'id', title: 'ID', visible: false, searchable: false, orderable: true },
            { data: 'name', title: 'İsim', visible: true, searchable: true, orderable: true, render: data => `<span class="text-nowrap">${data ?? ''}</span>` },
            { data: 'createdAt', title: 'Oluşturma Tarihi', visible: true, searchable: false, orderable: true, render: data => `<span class="text-nowrap">${data ? ShortDateString(data) : ''}</span>` },
            {
                data: 'isActive', title: 'Durum', visible: true, searchable: false, orderable: true,
                render: (data, type, full) => {
                    return `<span class="text-nowrap">
                                <button class="btn btn-outline-${data ? 'primary' : 'secondary'} btn-sm" data-id="${full.id}" data-command="changeStatus">${data ? 'Aktif' : 'Pasif'}</button>
                            </span>`;
                }
            },
            {
                data: null, title: 'İşlemler', className: 'dt-center', visible: true, searchable: false, orderable: false,
                render: (data, type, full) => `
                    <span class="text-nowrap">
                        <button class="btn btn-sm btn-icon me-2 edit-record" title="Düzenle" data-command="edit">
                            <i class="ri-edit-box-line ri-22px"></i>
                        </button>
                        <button class="btn btn-sm btn-icon delete-record" title="Sil" data-command="delete">
                            <i class="ri-delete-bin-7-line ri-22px"></i>
                        </button>
                    </span>`
            }
        ]
    },

    init(config) {
        const runInit = (resolvedConfig) => {
            if (Array.isArray(resolvedConfig.extraCommands)) {
                resolvedConfig.extraCommands.forEach(cmd => {
                    if (!this.allowedCommands.includes(cmd)) {
                        this.allowedCommands.push(cmd);
                    }
                });
            }

            if (resolvedConfig.extraCommandsHandlers) {
                this.extraCommandsHandlers = resolvedConfig.extraCommandsHandlers;
            }

            const mergedConfig = {
                ...this.baseConfig,
                ...resolvedConfig
            };

            this.page = mergedConfig.page;
            this.tableSelector = mergedConfig.tableSelector;
            this.insertFunc = mergedConfig.insertFunc;
            this.updateFunc = mergedConfig.updateFunc;
            this.buildAjaxData = mergedConfig.buildAjaxData ?? null;
            this.onModalShow = mergedConfig.onModalShow;
            this.onAddModalShow = mergedConfig.onAddModalShow;
            this.onEditModalShow = mergedConfig.onEditModalShow;
            this.onModalHide = mergedConfig.onModalHide;
            this.validationRules = mergedConfig.validationRules ?? null;
            this.validationPlugins = mergedConfig.validationPlugins ?? {};
            this.getFormData = mergedConfig.getFormData;
            this.order = mergedConfig.order;
            this.columns = typeof mergedConfig.columns === 'function' ? mergedConfig.columns : () => mergedConfig.columns;
            this.buttons = mergedConfig.buttons ?? null;
            this.extraButtons = mergedConfig.extraButtons ?? [];
            this.stateSave = mergedConfig.stateSave ?? false;
            this.colReorder = mergedConfig.colReorder ?? false;
            this.rowReorder = mergedConfig.rowReorder ?? null;

            if (typeof mergedConfig.renderTableHtml === 'function') {
                this.renderTableHtml = mergedConfig.renderTableHtml;
            } else if (mergedConfig.renderTableHtml === null) {
                this.renderTableHtml = this.defaultRenderTableHtml.bind(this);
            } else {
                this.renderTableHtml = () => {
                    const container = document.getElementById('tableContainer');
                    if (container) container.innerHTML = mergedConfig.renderTableHtml;
                };
            }

            this.renderTableHtml?.();
            this.initTable(this.columns());
            this.initForms();
            this.initEvents();
        };

        // beforeInit varsa, onu bekle
        if (typeof config.beforeInit === 'function') {
            const result = config.beforeInit();

            if (result instanceof Promise) {
                result.then(() => runInit(config));
            } else {
                runInit(config);
            }
        } else {
            runInit(config);
        }
    },

    defaultRenderTableHtml: function () {
        const containerId = 'tableContainer';
        const container = document.getElementById(containerId);

        if (!container) {
            console.error(`#${containerId} bulunamadı.`);
            return;
        }

        const tableClass = this.tableSelector.replace('.', '');

        container.innerHTML = `
            <!-- ${this.page} Table -->
            <div class="card">
                <div class="card-datatable">
                    <table class="${tableClass} table display nowrap border-top w-100"></table>
                </div>
            </div>
            <!--/ ${this.page} Table -->
        `;
    },

    initTable(columns) {
        const dataTables = $(this.tableSelector);

        if (dataTables.length) {
            this.dataTable = BasicDataTables({
                page: this.page,
                columns: columns,
                order: this.order,
                tableSelector: this.tableSelector,
                stateSave: this.stateSave,
                colReorder: this.colReorder,
                rowReorder: this.rowReorder,
                buttons: this.buttons,
                extraButtons: this.extraButtons,
                buildAjaxData: this.buildAjaxData
            });
        }
    },

    reloadTable() {
        this.dataTable?.ajax.reload(null, false);
    },

    initForms() {
        const initializedModals = new Set();
        const formConfigs = [
            { formId: `add${this.page}Form`, func: this.insertFunc, mode: 'Add' },
            { formId: `edit${this.page}Form`, func: this.updateFunc, mode: 'Edit' }
        ];

        formConfigs.forEach(({ formId, func, mode }) => {
            const form = document.getElementById(formId);
            if (!form) return;

            form.setAttribute('data-mode', mode);

            this.FormManager.initFormExtensions(form);

            const modal = form.closest('.modal');
            if (modal && !initializedModals.has(modal)) {
                this.initModalEvents?.(modal);
                initializedModals.add(modal);
            }

            const fvInstance = this.FormManager.initValidation(formId, this.validationRules, this.validationPlugins, (form) => {
                const formData = this.getFormData(form);
                func({
                    page: this.page,
                    data: formData,
                    successCallback: () => this.reloadTable()
                });
            });

            if (fvInstance) {
                this.FormManager.Validation.register(form, fvInstance);
            }
        });
    },

    initModalEvents(modal) {
        if (!modal || modal._modalEventsInitialized) return;

        const form = modal.querySelector('form');

        modal.addEventListener('shown.bs.modal', (event) => {
            if (!form) return;

            const mode = form.getAttribute('data-mode');
            const isEditModal = mode === 'Edit';
            const isAddModal = mode === 'Add';
            const data = isEditModal ? modal._editData : null;

            if (isEditModal && data) {
                Object.keys(data).forEach(key => {
                    const input = Array.from(form.elements).find(el => el.name && el.name.toLowerCase() === key.toLowerCase());
                    if (!input) return;
                    let value = data[key];

                    if (Array.isArray(value)) {
                        if (value.length && typeof value[0] === 'object' && 'name' in value[0]) {
                            value = value.map(v => v.name).join(', ');
                        }
                    } else if (value && typeof value === 'object' && 'name' in value) {
                        value = value.name;
                    }

                    if (input.type === 'checkbox') {
                        input.checked = Boolean(value);
                    } else if (input.tagName.toLowerCase() === 'select') {
                        input.value = value ?? '';
                    } else if (input.type === 'radio') {
                        form.querySelectorAll(`input[name="${input.name}"]`).forEach(radio => {
                            radio.checked = radio.value === value;
                        });
                    } else {
                        input.value = value ?? '';
                    }
                });
            }

            InvokeCallback.call(this, this.onModalShow, { modalId: modal.id, modalElement: modal, form: form, editData: modal._editData });
            InvokeCallback.call(this, this.onAddModalShow, { modalId: modal.id, modalElement: modal, form: form });
            InvokeCallback.call(this, this.onEditModalShow, { modalId: modal.id, modalElement: modal, form: form, editData: modal._editData });
        });

        modal.addEventListener('hide.bs.modal', () => {
            InvokeCallback.call(this, this.onModalHide, { modalId: modal.id, modalElement: modal, form: form, editData: modal._editData });

            modal._editData = null;

            if (form) {
                this.FormManager.Validation.resetFormValidation(form);
            }

            //document.querySelectorAll('.modal-backdrop').forEach(b => b.remove());
            //document.body.classList.remove('modal-open');
        });

        modal._modalEventsInitialized = true;
    },

    initEvents() {
        document.addEventListener('click', (e) => {
            const button = e.target.closest('[data-command]');
            if (!button) return;

            const command = button.getAttribute('data-command');
            if (!this.allowedCommands.includes(command)) return;

            let tableRow = button.closest('tr');
            let rowData = this.dataTable?.row(tableRow).data();

            if (!rowData) {
                const parentRowIndex = button.closest('tr')?.getAttribute('data-dt-row');
                if (parentRowIndex !== null && parentRowIndex !== undefined) {
                    const parentRow = this.dataTable.row(parseInt(parentRowIndex, 10));
                    if (parentRow) {
                        rowData = parentRow.data();
                        tableRow = parentRow.node();
                    }
                }
            }

            // Eğer extraCommandsHandlers'da ilgili komut varsa onu çağır
            if (this.extraCommandsHandlers[command]) {
                this.extraCommandsHandlers[command]({
                    page: this.page,
                    data: rowData,
                    button,
                    row: tableRow,
                    dt: this.dataTable
                });
                return; // extra command işlendi, standart işlemleri atla
            }

            // Diğer standart komutları işle
            HandleCommand({ page: this.page, dt: this.dataTable, button, data: rowData, row: tableRow });
        });

        setTimeout(() => {
            $('.dataTables_filter .form-control').removeClass('form-control-sm');
            $('.dataTables_length .form-select').removeClass('form-select-sm');
        }, 300);
    }
};

const CacheManager = (function () {
    let _data = []; // private

    return {
        Set(types, callback) {
            _data = types || [];
            if (callback) callback();
        },
        GetBy(key, value) {
            return _data.find(item => item[key] === value) || null;
        },
        GetAllBy(key, value) {
            return _data.filter(item => item[key] === value);
        },
        Get(name) {
            return _data.find(item => item.name === name) || null;
        },
        GetQuery(typeName) {
            const names = Array.isArray(typeName) ? typeName : [typeName];
            return _data
                .filter(item => names.includes(item.text))
                .map(item => `typeIds=${encodeURIComponent(item.value)}`)
                .join('&');
        },
        GetAll() {
            return [..._data]; // dışarıdan erişim gerekiyorsa kopya ver
        }
    };
})();

function BasicDataTables({ page, columns, order, tableSelector, stateSave, colReorder, rowReorder, pageLength = 10, languageUrl = '/json/datatables/locales/tr.json', buttons = null, extraButtons = [], buildAjaxData = null }) {
    const $table = $(tableSelector);

    if ($.fn.DataTable.isDataTable($table)) {
        console.warn(`DataTable zaten başlatıldı: ${tableSelector}`);
        return $table.DataTable(); // var olan instance'ı döndür
    }
    let isRowReorderBound = false;

    const defaultButtons = [
        {
            text: 'Ekle',
            className: 'add-new btn btn-primary mb-3 mb-md-0',
            attr: {
                'data-command': 'add'
                //'data-bs-toggle': 'modal',
                //'data-bs-target': `#add${page}Modal`
            },
            order: 10,
            init: function (api, node) {
                $(node).removeClass('btn-secondary');
            }
        }
    ];

    const finalButtons = (buttons !== null ? buttons : defaultButtons.concat(extraButtons));

    finalButtons.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

    const config = {
        processing: true,
        serverSide: true,
        paging: true,
        pageLength: pageLength,
        pagingType: "full_numbers",
        ajax: {
            url: `/${page}/LoadTable`,
            type: "POST",
            contentType: "application/json",
            data: function (d) {
                if (typeof buildAjaxData === 'function') {
                    const extraData = buildAjaxData();
                    Object.assign(d, extraData);
                }

                return JSON.stringify(d);
            },
            dataSrc: function (result) {
                if (result.status.success) {
                    result.draw = result.content.draw;
                    result.recordsTotal = result.content.recordsTotal;
                    result.recordsFiltered = result.content.recordsFiltered;
                    return result.content.data;
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Hata!',
                        text: result.status.message,
                        customClass: { confirmButton: 'btn btn-danger' }
                    });
                    return [];
                }
            },
            error: function (xhr, status) {
                Swal.fire({
                    icon: 'error',
                    title: 'Hata!',
                    text: getErrorMessage(xhr, status),
                    customClass: { confirmButton: 'btn btn-danger' }
                });
            }
        },
        columns,
        order,
        dom: `
            <"row mx-1"
                <"col-sm-12 col-md-3" <"float-start"f>>
                <"col-sm-12 col-md-9"<"dt-action-buttons text-xl-end text-lg-start text-md-end text-start d-flex align-items-center justify-content-md-end justify-content-center flex-wrap mt-6"B>>
            >t
            <"row mx-2"
                <"col-sm-12 col-md-6"i>
                <"col-sm-12 col-md-6"p>
            >`,
        language: { url: languageUrl },
        buttons: finalButtons,
        responsive: {
            details: {
                display: $.fn.dataTable.Responsive.display.modal({ header: () => 'Detay' }),
                type: 'column',
                renderer: function (api, rowIdx, columns) {
                    const data = columns.map(col => {
                        if (!col.title) return '';

                        let displayData = col.data;

                        // <span data-link=""> üzerinden veri al
                        if (typeof displayData === 'string') {
                            const tempDiv = document.createElement('div');
                            tempDiv.innerHTML = displayData;
                            const spanTag = tempDiv.querySelector('[data-link]');
                            if (spanTag) {
                                displayData = spanTag.getAttribute('data-link') || displayData;
                            }
                        }

                        return `<tr data-dt-row="${col.rowIndex}" data-dt-column="${col.columnIndex}">
                                    <td>${col.title}:</td>
                                    <td>${displayData}</td>
                                </tr>`;
                    }).join('');

                    return data ? $('<table class="table"><tbody></tbody></table>').append(data) : false;
                }
            }
        }
    };

    if (colReorder) {
        config.colReorder = true;
    }

    if (rowReorder && typeof rowReorder.dataSrc === 'string' && rowReorder.dataSrc.trim() !== '') {
        config.rowReorder = {
            dataSrc: rowReorder.dataSrc,
            selector: rowReorder.selector || 'tr',
            update: typeof rowReorder.update === 'boolean' ? rowReorder.update : true
        };

        config.initComplete = function (a,response) {
            let table = $table.DataTable();

            if (!isRowReorderBound) {
                table.on('row-reorder', function (e, diff, edit) {
                    if (!diff?.length) return;

                    const getParentId = (rowData) => rowData?.parentModule?.id ?? null;
                    const firstRowData = table.row(diff[0].node).data();
                    const firstParentId = getParentId(firstRowData);

                    const hasDifferentParent = diff.some(item => {
                        const rowData = table.row(item.node).data();
                        return getParentId(rowData) !== firstParentId;
                    });

                    if (hasDifferentParent) {
                        diff.forEach(item => {
                            const rowData = table.row(item.node).data();
                            const parentId = getParentId(rowData);

                            if (parentId !== firstParentId) {
                                $(item.node)
                                    .addClass('table-warning')
                                    .attr('title', 'Farklı üst modül: Sıralanamaz')
                                    .tooltip({ placement: 'top' });
                            }
                        });

                        Swal.fire({
                            icon: 'warning',
                            title: 'Geçersiz Sıralama',
                            text: 'Sadece aynı üst modüle (ParentId) sahip satırlar kendi aralarında sıralanabilir.',
                            customClass: { confirmButton: 'btn btn-warning' }
                        });

                        $table.find('tbody').addClass('table-danger');
                        setTimeout(() => {
                            $table.find('tbody').removeClass('table-danger');
                            table.ajax.reload(null, false);
                        }, 1000);

                        return;
                    }

                    const backendField = rowReorder.backendField || (
                        rowReorder.dataSrc.charAt(0).toUpperCase() + rowReorder.dataSrc.slice(1)
                    );

                    const movedRows = diff.map(item => ({
                        Id: table.row(item.node).data().id,
                        [backendField]: item.newData
                    }));

                    if (movedRows.length > 0) {
                        $.ajax({
                            url: `/${page}/ReOrder`,
                            method: 'POST',
                            contentType: 'application/json',
                            data: JSON.stringify(movedRows),
                            success: function (res) {
                                if (!res.status?.success) {
                                    Swal.fire({ icon: 'error', title: 'Hata!', text: res.status?.message, customClass: { confirmButton: 'btn btn-danger' } });
                                }
                            },
                            error: function (xhr, status) {
                                Swal.fire({ icon: 'error', title: 'Hata!', text: getErrorMessage(xhr, status), customClass: { confirmButton: 'btn btn-danger' } });
                            },
                            complete: function () {
                                // Success veya error fark etmeksizin her durumda reload yap
                                table.ajax.reload(null, false);
                            }
                        });
                    }
                });

                isRowReorderBound = true;
            }
        };
    }

    if (stateSave) {
        let isSavingState = false;
        let columnsLastState = null;

        config.stateSave = true;
        config.stateSaveCallback = function (settings, data) {
            const currentState = JSON.stringify(data);

            if (isSavingState || currentState === columnsLastState) return;

            isSavingState = true;
            columnsLastState = currentState;

            data.search.search = '';

            $.ajax({
                url: `/Home/SaveTableState`,
                method: 'POST',
                data: JSON.stringify({ table: page, data: currentState }),
                contentType: 'application/json',
                complete: function () {
                    isSavingState = false;
                }
            });
        };
        config.stateLoadCallback = function (settings) {
            let loadedState = null;

            $.ajax({
                url: `/Home/LoadTableState?table=${encodeURIComponent(page)}`,
                method: 'GET',
                async: false, // dikkat: senkron olmalı
                success: function (result) {
                    if (result.status.success) {
                        loadedState = JSON.parse(result.content);
                        columnsLastState = JSON.stringify(loadedState);
                    }
                    else {
                        console.log(result.content.message);
                    }
                },
                error: function (xhr, status, error) {
                    var message = getErrorMessage(xhr, status);
                    console.log(message);
                }
            });

            return loadedState;
        };
    }

    const table = $table.DataTable(config);

    return table;
}

function CreateFormValidation({ formId, rules, onValidSubmit, plugins = {} }) {
    const formElement = document.getElementById(formId);
    if (!formElement) {
        console.warn(`Form '${formId}' bulunamadı.`);
        return;
    }

    const submitButton = formElement.querySelector('#submitButton');
    if (!submitButton) {
        console.warn(`Form '${formId}' içinde #submitButton bulunamadı.`);
        return;
    }

    // 🔐 rules yoksa, doğrudan submit butonuna listener ekle
    if (!rules || typeof rules !== 'object' || Object.keys(rules).length === 0) {
        submitButton.addEventListener('click', () => {
            onValidSubmit(formElement);
        });
        return;
    }

    // Varsayılan plugin ayarları
    const defaultPlugins = {
        trigger: new FormValidation.plugins.Trigger(),
        bootstrap5: new FormValidation.plugins.Bootstrap5({
            eleInvalidClass: '',
            eleValidClass: '',
            rowSelector: '.col-12',
        }),
        submitButton: new FormValidation.plugins.SubmitButton(),
        autoFocus: new FormValidation.plugins.AutoFocus()
    };

    // Eğer özel plugin ayarları varsa, override etsin
    const finalPlugins = {
        ...defaultPlugins,
        ...plugins
    };

    const fv = FormValidation.formValidation(formElement, {
        fields: rules,
        plugins: finalPlugins
    });

    submitButton.addEventListener('click', function () {
        fv.validate().then(function (status) {
            if (status === 'Valid') {
                onValidSubmit(formElement);
            }
        });
    });

    return fv;
}

function CreateRequiredValidator({ dataTagifyName, dataFieldName = 'IsRequired', dataFieldvalue, message }) {
    return {
        validators: {
            callback: {
                message,
                callback: function (input) {
                    const domInput = input.element || input;
                    const form = domInput?.form;

                    if (!form) {
                        console.warn("Form bulunamadı.");
                        return true; // form yoksa valid say
                    }

                    const selectedValue = form?.ParseTagifySelection?.(domInput.name);
                    const requiredTagify = form?.ParseTagifySelection?.(dataTagifyName);

                    const isRequired = requiredTagify?.[dataFieldName] === dataFieldvalue;
                    const hasValue = Array.isArray(selectedValue) ? selectedValue.length > 0 : selectedValue !== null && typeof selectedValue === 'object' && Object.keys(selectedValue).length > 0;
                    const result = !isRequired || hasValue;

                    return result;
                }
            }
        }
    };
}

function AjaxPostRequest({ url, data, modalElement, successCallback, errorCallback }) {
    $.ajax({
        url: url,
        type: "POST",
        contentType: "application/json",
        data: JSON.stringify(data),
        success: function (response) {
            if (response.status.success) {
                const btnClassMap = {
                    success: 'btn btn-success',
                    warning: 'btn btn-warning',
                    info: 'btn btn-info'
                };
                const level = (response.status.level && typeof response.status.level === 'string') ? response.status.level.toLowerCase() : 'success';

                Swal.fire({
                    icon: level,
                    title: response.status.message,
                    customClass: {
                        confirmButton: btnClassMap[level]
                    }
                }).then(() => {
                    if (modalElement && level === 'success') {
                        var modalInstance = bootstrap.Modal.getInstance(modalElement);
                        modalInstance?.hide();
                    }
                    // Eğer özel başarı sonrası işlem varsa çağır
                    successCallback?.(response);
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Hata!',
                    text: response.status.message,
                    customClass: {
                        confirmButton: 'btn btn-danger'
                    }
                });
            }
        },
        error: function (xhr, status, error) {
            Swal.fire({
                icon: 'error',
                title: getErrorTitle(xhr, status),
                html: getErrorMessage(xhr, status),
                customClass: {
                    confirmButton: 'btn btn-danger'
                }
            });
            // Eğer özel hata sonrası işlem varsa çağır
            errorCallback?.(xhr, status, error);
        }
    });
}

function InsertRequest({ page, data, successCallback, errorCallback }) {
    delete data.Id;
    return AjaxPostRequest({
        url: "/" + page + "/Insert",
        data,
        modalElement: document.getElementById(`add${page}Modal`),
        successCallback,
        errorCallback
    });
}

function UpdateRequest({ page, data, successCallback, errorCallback }) {
    return AjaxPostRequest({
        url: "/" + page + "/Update",
        data,
        modalElement: document.getElementById(`edit${page}Modal`),
        successCallback,
        errorCallback
    });
}

function HandleCommand({ page, dt, button, data, row }) {
    const command = button.getAttribute('data-command');

    if (!PageManager.isAllowedCommand(command)) {
        console.warn(`İzin verilmeyen komut: ${command}`);
        return;
    }

    switch (command) {
        case "add":
            const addModalElement = document.getElementById(`add${page}Modal`);
            const addModalInstance = new bootstrap.Modal(addModalElement);
            addModalInstance.show();
            break;
        case "edit":
            const editModalElement = document.getElementById(`edit${page}Modal`);
            editModalElement._editData = data;
            const editModalInstance = new bootstrap.Modal(editModalElement);
            editModalInstance.show();
            break;
        case "delete":
            const modal = button.closest('.modal');
            DeleteRow(page, data.id, dt, row, modal);
            break;
        case "changeStatus":
            ChangeStatus(page, data.id, button);
            break;
        case "changeRequired":
            const url = `/${page}/ChangeRequired/`;
            const changeParameterData = { id: data.id };
            ChangeParameter(url, changeParameterData, button, 'Kaydı değiştirmek istediğinizden emin misiniz?', 'Evet', 'Hayır');
            break;
        default:
            if (typeof PageManager.onRowButtonClick === 'function') {
                PageManager.onRowButtonClick.call(PageManager, command, data, button, dt);
            }
            break;
    }
}

function DeleteRow(page, id, dt, row, modal) {
    Swal.fire({
        title: 'Silmek istediğinizden emin misiniz?',
        icon: 'warning',
        showCancelButton: false,
        confirmButtonText: 'Evet',
        cancelButtonText: 'Hayır',
        customClass: {
            confirmButton: 'btn btn-primary me-2',
            cancelButton: 'btn btn-label-secondary'
        },
        buttonsStyling: false
    }).then(function (result) {
        if (result.value) {
            $.ajax({
                url: "/" + page + "/Delete",
                type: "POST",
                contentType: "application/json",
                dataType: "json",
                data: JSON.stringify({ id: id }),
                success: function (response) {
                    if (modal) {
                        var modalInstance = bootstrap.Modal.getInstance(modal);
                        modalInstance.hide();
                    }
                    dt.row(row).remove().draw();
                    Swal.fire({
                        icon: 'success',
                        title: 'Silindi!',
                        text: response.status.message,
                        customClass: {
                            confirmButton: 'btn btn-success'
                        }
                    });
                },
                error: function () {
                    Swal.fire({
                        icon: 'error',
                        title: 'Hata!',
                        text: 'Silme işlemi sırasında bir hata oluştu.',
                        customClass: {
                            confirmButton: 'btn btn-danger'
                        }
                    });
                }
            });
        }
    });
}

function ChangeParameter(url, data, button, alertText, trueText, falseText) {
    Swal.fire({
        icon: 'question',
        title: alertText,
        showCancelButton: false,
        confirmButtonText: 'Evet',
        cancelButtonText: 'Hayır',
        customClass: {
            confirmButton: 'btn btn-primary me-2',
            cancelButton: 'btn btn-label-secondary'
        },
        buttonsStyling: false
    }).then(function (result) {
        if (result.value) {
            $.ajax({
                url: url,
                type: "POST",
                contentType: "application/json",
                dataType: "json",
                data: JSON.stringify(data),
                success: function (response) {
                    var buttonText = trueText;
                    var addClass = 'btn-outline-primary';
                    var removeClass = 'btn-outline-secondary';

                    if (!response.content) {
                        buttonText = falseText;
                        addClass = 'btn-outline-secondary';
                        removeClass = 'btn-outline-primary';
                    }

                    button.textContent = buttonText;
                    button.classList.remove(removeClass);
                    button.classList.add(addClass);

                    Swal.fire({
                        icon: 'success',
                        title: 'İşlem başarılı!',
                        text: response.status.message,
                        customClass: {
                            confirmButton: 'btn btn-success'
                        }
                    }).then(function (result) {
                        PageManager.reloadTable();
                    });
                },
                error: function (xhr, status, error) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Hata!',
                        text: getErrorMessage(xhr, status),
                        customClass: {
                            confirmButton: 'btn btn-danger'
                        }
                    });
                }
            });
        }
        /*else if (result.dismiss === Swal.DismissReason.cancel) {
          Swal.fire({
            title: 'İptal Edildi',
            text: 'İşlem iptal edildi.',
            icon: 'error',
            customClass: {
              confirmButton: 'btn btn-success'
            }
          });
        }*/
    });
}

function ChangeStatus(page, id, statusButton) {
    var url = "/" + page + "/ChangeStatus";
    var data = { id: id };
    ChangeParameter(url, data, statusButton, 'Durum değiştirmek istediğinizden emin misiniz?', 'Aktif', 'Pasif');
}

function RenderIcons(option) {
    if (!option.text) {
        return null;
    }

    return "<i class='" + option.text + " me-2'></i> " + option.text;
}

function ShortDateString(data) {
    if (!data) {
        return "Tarih Format Hatası";
    }
    let date = new Date(data);
    return date.getDate().toString().padStart(2, "0") + '.' + (date.getMonth() + 1).toString().padStart(2, "0") + '.' + date.getFullYear().toString().padStart(4, "0");
}

function InvokeCallback(fn, args) {
    if (typeof fn === 'function') fn.call(this, args);
}
