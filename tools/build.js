/**
 * Unified Build Script for Dobra Blocks
 *
 * This script orchestrates the entire schema generation pipeline:
 * 1. Generate comprehensive schemas from minimal schemas + HTML structure
 * 2. Generate the editor schemas
 * 3. Generate CSS variables
 *
 * @package Dobra Blocks
 * @since 1.0.0
 */

const fs = require('fs');
const path = require('path');

// ============================================================================
// Configuration
// ============================================================================

const BLOCKS = ['accordion', 'tabs', 'toc'];
// Blocks with behaviour options only: no themes, no CSS variables, nothing to expand
const PLAIN_BLOCKS = ['accordion-group'];
const ROOT_DIR = path.resolve(__dirname, '..');

const PATHS = {
	schemas: {
		blocks: path.join(ROOT_DIR, 'schemas', 'blocks'),
		generated: path.join(ROOT_DIR, 'schemas', 'generated'),
		structures: path.join(ROOT_DIR, 'schemas'),
	},
	generators: {
		cssVars: path.join(__dirname, 'generators', 'css-vars.js'),
		options: path.join(__dirname, 'generators', 'options.js'),
		cssMappingsPhp: path.join(__dirname, 'generators', 'css-mappings-php.js'),
	}
};

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if a file exists
 * @param {string} filePath - Path to check
 * @return {boolean} True if file exists
 */
function fileExists(filePath) {
	try {
		return fs.existsSync(filePath);
	} catch (err) {
		return false;
	}
}

/**
 * Ensure directory exists
 * @param {string} dirPath - Directory path
 */
function ensureDir(dirPath) {
	if (!fs.existsSync(dirPath)) {
		fs.mkdirSync(dirPath, { recursive: true });
	}
}

/**
 * Log step header
 * @param {number} stepNum - Step number
 * @param {string} description - Step description
 */
function logStep(stepNum, description) {
	console.log(`\n${'='.repeat(60)}`);
	console.log(`Step ${stepNum}: ${description}`);
	console.log('='.repeat(60));
}

/**
 * Log success message
 * @param {string} message - Success message
 */
function logSuccess(message) {
	console.log(`✓ ${message}`);
}

/**
 * Log info message
 * @param {string} message - Info message
 */
function logInfo(message) {
	console.log(`  ${message}`);
}

/**
 * Log warning message
 * @param {string} message - Warning message
 */
function logWarning(message) {
	console.log(`⚠ ${message}`);
}

/**
 * Log error message
 * @param {string} message - Error message
 */
function logError(message) {
	console.error(`✗ ${message}`);
}

// ============================================================================
// Schema Generation Pipeline
// ============================================================================

/**
 * Step 1: Generate Comprehensive Schemas
 *
 * This step loads minimal schemas and HTML structures, then uses the
 * orchestrator to generate comprehensive schemas with all metadata.
 */
async function generateComprehensiveSchemas() {
	logStep(1, 'Generating Comprehensive Schemas');

	// Load required modules
	const { parseHTMLTemplate } = require('../schemas/parsers/html-parser');
	const { mergeStructureIntoSchema } = require('../schemas/parsers/merger');
	const { createComprehensiveSchema, writeComprehensive } = require('../schemas/parsers/orchestrator');

	// Ensure output directory exists
	ensureDir(PATHS.schemas.generated);

	let successCount = 0;
	let errorCount = 0;

	for (const block of BLOCKS) {
		try {
			logInfo(`\nProcessing ${block}...`);

			// Define paths
			const minimalSchemaPath = path.join(PATHS.schemas.blocks, `${block}.json`);
			const structurePath = path.join(PATHS.schemas.structures, `${block}-structure.html`);
			const outputPath = path.join(PATHS.schemas.generated, `${block}.json`);

			// Check if minimal schema exists
			if (!fileExists(minimalSchemaPath)) {
				logError(`Minimal schema not found: ${minimalSchemaPath}`);
				errorCount++;
				continue;
			}

			// Check if structure file exists
			if (!fileExists(structurePath)) {
				logError(`Structure file not found: ${structurePath}`);
				errorCount++;
				continue;
			}

			// Load minimal schema
			const minimalSchema = JSON.parse(fs.readFileSync(minimalSchemaPath, 'utf8'));
			logInfo(`  Loaded minimal schema (${Object.keys(minimalSchema.attributes || {}).length} attributes)`);

			// Parse HTML structure
			const htmlStructure = parseHTMLTemplate(structurePath);
			logInfo(`  Parsed HTML structure (${Object.keys(htmlStructure.elements || {}).length} elements)`);

			// Merge structure into schema
			const mergedSchema = mergeStructureIntoSchema(minimalSchema, htmlStructure);
			logInfo(`  Merged schema with structure`);

			// Create comprehensive schema
			const comprehensiveSchema = createComprehensiveSchema(mergedSchema);

			// Verify structure is embedded
			if (!comprehensiveSchema.structure) {
				logWarning(`  Structure not found in comprehensive schema!`);
			} else {
				logInfo(`  Structure embedded (${Object.keys(comprehensiveSchema.structure.elements || {}).length} elements)`);
			}

			// Write comprehensive schema
			writeComprehensive(outputPath, comprehensiveSchema);

			logSuccess(`Generated comprehensive schema for ${block}`);
			logInfo(`  Total attributes: ${comprehensiveSchema._meta?.totalAttributes || 0}`);
			logInfo(`  Total CSS vars: ${comprehensiveSchema._meta?.totalCssVars || 0}`);
			logInfo(`  Output: ${path.relative(ROOT_DIR, outputPath)}`);

			successCount++;
		} catch (error) {
			logError(`Failed to generate ${block}: ${error.message}`);
			if (process.env.DEBUG) {
				console.error(error.stack);
			}
			errorCount++;
		}
	}

	for (const block of PLAIN_BLOCKS) {
		fs.copyFileSync(
			path.join(PATHS.schemas.blocks, `${block}.json`),
			path.join(PATHS.schemas.generated, `${block}.json`)
		);
		logSuccess(`Copied the schema of ${block}`);
		successCount++;
	}

	// Summary
	console.log(`\n${'-'.repeat(60)}`);
	logInfo(`Processed ${BLOCKS.length} blocks: ${successCount} succeeded, ${errorCount} failed`);

	if (errorCount > 0) {
		throw new Error(`Failed to generate ${errorCount} comprehensive schema(s)`);
	}

	return successCount;
}

/**
 * Step 2: Generate Editor Schemas
 *
 * The part of each schema the editor loads: attribute definitions and sidebar options.
 */
async function generateEditorSchemas() {
	logStep(2, 'Generating Editor Schemas');
	const generator = require('./generators/editor-schema');
	const files = generator.generateEditorSchemas(
		[...BLOCKS, ...PLAIN_BLOCKS],
		PATHS.schemas.generated,
		path.join(ROOT_DIR, 'shared', 'config')
	);
	files.forEach((file) => logSuccess(`Generated ${path.relative(ROOT_DIR, file)}`));
	return files.length;
}

/**
 * Step 3: Generate CSS Variables
 *
 * This step generates CSS variable files for editor and frontend.
 * Uses comprehensive schema as single source of truth.
 */
async function generateCssVariables() {
	logStep(3, 'Generating CSS Variables');

	let totalGenerated = 0;

	// How the editor and the saved HTML write each option
	const cssVarFiles = require(PATHS.generators.cssVars).generateCssVars(
		BLOCKS,
		PATHS.schemas.generated,
		path.join(ROOT_DIR, 'shared', 'config')
	);
	cssVarFiles.forEach((file) => logSuccess(`Generated ${path.relative(ROOT_DIR, file)}`));
	totalGenerated += cssVarFiles.length;

	// Generate PHP mappings (theme CSS). Not optional: without it saved themes have no effect.
	logInfo('\nGenerating PHP CSS mappings...');
	const { generateCssMappingsPhp } = require(PATHS.generators.cssMappingsPhp);
	const mappingCount = generateCssMappingsPhp(
		BLOCKS,
		PATHS.schemas.generated,
		path.join(ROOT_DIR, 'server', 'css-defaults', 'css-mappings-generated.php')
	);
	logSuccess(`Generated css-mappings-generated.php (${mappingCount} mappings)`);
	totalGenerated++;

	logInfo('\nGenerating behaviours, icon names and block.json attributes...');
	const { generateOptions } = require(PATHS.generators.options);
	const files = generateOptions(
		[...BLOCKS, ...PLAIN_BLOCKS],
		PATHS.schemas.generated,
		ROOT_DIR
	);
	files.forEach((file) => logSuccess(`Generated ${path.relative(ROOT_DIR, file)}`));
	totalGenerated += files.length;

	const { generateNative } = require('./generators/native');
	const nativeFiles = generateNative(PATHS.schemas.generated, ROOT_DIR, require(PATHS.generators.options));
	nativeFiles.forEach((file) => logSuccess(`Generated ${path.relative(ROOT_DIR, file)}`));
	totalGenerated += nativeFiles.length;

	const { generateLucideIconsPhp } = require('./generators/lucide-icons-php');
	const iconCount = generateLucideIconsPhp(
		path.join(ROOT_DIR, 'server', 'css-defaults', 'lucide-icons-generated.php')
	);
	logSuccess(`Generated lucide-icons-generated.php (${iconCount} icons)`);
	totalGenerated++;

	return totalGenerated;
}

/**
 * Step 4: Generate SCSS Selector Rules
 *
 * This step generates SCSS files that apply CSS variables to DOM selectors.
 * This is the critical missing step that actually applies the variables to elements.
 */
async function generateScssRules() {
	logStep(4, 'Generating SCSS Selector Rules');

	const scssGeneratorPath = path.join(ROOT_DIR, 'schemas', 'parsers', 'expansors', 'scss-generator.js');

	if (!fileExists(scssGeneratorPath)) {
		logWarning('SCSS generator not found - skipping');
		logInfo(`Expected: ${scssGeneratorPath}`);
		return 0;
	}

	const { generateAndWriteSCSS } = require(scssGeneratorPath);

	const { getCurveStyles } = require('../schemas/parsers/expansors/animation');
	const readSchema = (block) =>
		JSON.parse(fs.readFileSync(path.join(PATHS.schemas.generated, `${block}.json`), 'utf8'));
	fs.writeFileSync(
		path.join(ROOT_DIR, 'styles', 'shared', 'motion-generated.scss'),
		'/* AUTO-GENERATED from schemas/parsers/expansors/animation.js - DO NOT EDIT. */\n\n' +
			getCurveStyles(BLOCKS.map(readSchema))
	);
	logSuccess('Generated styles/shared/motion-generated.scss');

	let successCount = 0;
	let errorCount = 0;

	for (const block of BLOCKS) {
		try {
			logInfo(`\nGenerating SCSS rules for ${block}...`);

			// Load comprehensive schema
			const schemaPath = path.join(PATHS.schemas.generated, `${block}.json`);
			if (!fileExists(schemaPath)) {
				logError(`Comprehensive schema not found: ${schemaPath}`);
				errorCount++;
				continue;
			}

			const comprehensiveSchema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));

			// Create output directory if needed
			const outputDir = path.join(ROOT_DIR, 'styles', 'blocks', block, 'generated');
			ensureDir(outputDir);

			// Generate SCSS file
			const outputPath = path.join(outputDir, 'styles-generated.scss');
			generateAndWriteSCSS(comprehensiveSchema, outputPath);

			logSuccess(`Generated ${block}/generated/styles-generated.scss`);
			logInfo(`  Output: ${path.relative(ROOT_DIR, outputPath)}`);

			successCount++;
		} catch (error) {
			logError(`Failed to generate SCSS for ${block}: ${error.message}`);
			if (process.env.DEBUG) {
				console.error(error.stack);
			}
			errorCount++;
		}
	}

	// Summary
	console.log(`\n${'-'.repeat(60)}`);
	logInfo(`Generated ${successCount} SCSS file(s), ${errorCount} failed`);

	if (errorCount > 0) {
		throw new Error(`Failed to generate ${errorCount} SCSS file(s)`);
	}

	return successCount;
}

// ============================================================================
// Main Build Pipeline
// ============================================================================

/**
 * Main build function
 */
async function build() {
	console.log('🚀 Building Dobra Blocks Schema Pipeline\n');
	console.log(`Root: ${ROOT_DIR}`);
	console.log(`Blocks: ${BLOCKS.join(', ')}\n`);

	const startTime = Date.now();
	let totalGenerated = 0;

	try {
		// Step 1: Generate comprehensive schemas
		totalGenerated += await generateComprehensiveSchemas();

		// Step 2: Generate editor schemas
		totalGenerated += await generateEditorSchemas();

		// Step 3: Generate CSS variables (Phase 5)
		totalGenerated += await generateCssVariables();

		// Step 4: Generate SCSS selector rules (applies CSS vars to DOM)
		totalGenerated += await generateScssRules();

		// Success summary
		const duration = ((Date.now() - startTime) / 1000).toFixed(2);
		console.log(`\n${'='.repeat(60)}`);
		console.log('✅ Schema Build Complete!');
		console.log('='.repeat(60));
		logInfo(`Generated ${totalGenerated} file(s) in ${duration}s`);
		console.log();

	} catch (error) {
		const duration = ((Date.now() - startTime) / 1000).toFixed(2);
		console.log(`\n${'='.repeat(60)}`);
		console.log('❌ Schema Build Failed');
		console.log('='.repeat(60));
		logError(error.message);
		if (process.env.DEBUG) {
			console.error(error.stack);
		}
		console.log();
		logInfo(`Failed after ${duration}s`);
		console.log();
		process.exit(1);
	}
}

// ============================================================================
// CLI Entry Point
// ============================================================================

// Run build if executed directly
if (require.main === module) {
	build().catch(error => {
		console.error('Unhandled error:', error);
		process.exit(1);
	});
}

module.exports = {
	build,
	generateComprehensiveSchemas,
	generateEditorSchemas,
	generateCssVariables,
	generateScssRules,
};
